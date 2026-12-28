import {
  BadRequestException, ConflictException, Injectable, Logger, NotFoundException, OnApplicationBootstrap, OnModuleDestroy, UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { DataSource, EntityManager, FindOptionsSelect, Repository } from 'typeorm';
import { AiScoringService, ScoreOutput } from '../ai-scoring/ai-scoring.service';
import { StorageService } from '../common/storage/storage.service';
import { CreditsService, NoCreditsException } from '../credits/credits.service';
import { MockTestAttempt, MockTestAttemptStatus } from '../mock-test/mock-test.entity';
import { MockResultService, questionIds } from '../mock-test/mock-result.service';
import { Question } from '../questions/question.entity';
import { hasAnswerKey } from '../scoring/objective';
import { needsAi } from '../scoring/rubric';
import { UsersService } from '../users/users.service';
import { Attempt, AttemptStatus } from './attempt.entity';

const STALE_AFTER_MS = 10 * 60_000;
/** Speech analysis is CPU-bound and Gemini has a rate limit, so scoring runs a few at a time. */
const MAX_PARALLEL = 3;
const UNIQUE_VIOLATION = '23505';

const RESULT = {
  id: true, questionId: true, mockAttemptId: true, audioUrl: true, textAnswer: true, selectedAnswers: true, totalScore: true, maxScore: true,
  scoreRatio: true, scoreBreakdown: true, scoredBy: true, rubricVersion: true, evidence: true, feedback: true, tutorTip: true, wordErrors: true,
  vocabSuggestions: true, transcription: true, status: true, duration: true, createdAt: true,
} satisfies FindOptionsSelect<Attempt>;

/** Attempts a learner or an editor may send for scoring again. */
const CAN_RESCORE = `(status IN ('ERROR', 'UNSCORED') OR (status = 'SCORED' AND "scoredBy" = 'offline'))`;

interface Answer { textAnswer?: string; selectedAnswers?: any; duration?: number }

@Injectable()
export class AttemptsService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(AttemptsService.name);
  private readonly queue: (() => Promise<void>)[] = [];
  private running = 0;
  private timer: NodeJS.Timeout;

  constructor(
    @InjectRepository(Attempt) private attempts: Repository<Attempt>,
    @InjectRepository(Question) private questions: Repository<Question>,
    private db: DataSource,
    private ai: AiScoringService,
    private storage: StorageService,
    private users: UsersService,
    private credits: CreditsService,
    private mockResults: MockResultService,
  ) {}

  async onApplicationBootstrap() {
    await this.failStale();
    this.timer = setInterval(() => this.failStale().catch((e) => this.logger.error(e)), 5 * 60_000);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  // Submitting

  async submitSpeaking(p: { userId: string; questionId: string; audioBuffer?: Buffer; duration?: number; mockAttemptId?: string }) {
    const question = await this.question(p.questionId);
    if (!question.type.startsWith('SPEAKING_')) throw new BadRequestException('Câu này không phải dạng Speaking');
    if (!p.audioBuffer?.length) throw new BadRequestException('Thiếu bản ghi âm');

    const mock = p.mockAttemptId ? await this.openMock(p.mockAttemptId, p.userId, question.id) : null;
    if (mock) {
      const sent = await this.attempts.findOneBy({ mockAttemptId: mock.id, questionId: question.id });
      if (sent) return { id: sent.id, status: sent.status };
    }

    // The recording is stored before anything is scored, so a failed run can be repeated.
    const attempt = await this.create({ userId: p.userId, question, duration: p.duration, mockAttemptId: mock?.id }, { keepWithoutCredit: !!mock });
    try {
      await this.attempts.update(attempt.id, { audioUrl: await this.storage.saveAudio(attempt.id, p.audioBuffer) });
    } catch (err) {
      await this.fail(attempt, err);
      return { id: attempt.id, status: AttemptStatus.ERROR };
    }
    if (attempt.status === AttemptStatus.SCORING) this.enqueue(attempt, question);
    return { id: attempt.id, status: attempt.status };
  }

  async submitText(p: Answer & { userId: string; questionId: string }) {
    const question = await this.question(p.questionId);
    if (question.type.startsWith('SPEAKING_')) throw new BadRequestException('Câu này cần bản ghi âm');
    if (!needsAi(question.type)) return this.scoreByKey(question, p);
    if (!p.textAnswer?.trim()) throw new BadRequestException('Bài làm đang trống');
    const attempt = await this.create({ userId: p.userId, question, ...p }, {});
    this.enqueue(attempt, question);
    return { id: attempt.id, status: attempt.status };
  }

  private async scoreByKey(question: Question, p: Answer & { userId: string }) {
    if (!hasAnswerKey(question)) {
      throw new UnprocessableEntityException({ code: 'NO_ANSWER_KEY', message: 'Câu này chưa có đáp án nên chưa chấm được.' });
    }
    const r = await this.ai.score({ question, textAnswer: p.textAnswer, selectedAnswers: p.selectedAnswers });
    const saved = await this.attempts.save(this.attempts.create({
      userId: p.userId, questionId: question.id, textAnswer: p.textAnswer, selectedAnswers: p.selectedAnswers, duration: p.duration,
      ...columns(r), status: AttemptStatus.SCORED,
    }));
    await this.afterScoring(p.userId, null);
    return { id: saved.id, status: saved.status, ...columns(r) };
  }

  /** Charges one credit and creates the attempt together, so neither can exist without the other. */
  private async create(
    p: Answer & { userId: string; question: Question; mockAttemptId?: string }, opts: { keepWithoutCredit?: boolean },
  ): Promise<Attempt> {
    const row = {
      id: randomUUID(), userId: p.userId, questionId: p.question.id, textAnswer: p.textAnswer, selectedAnswers: p.selectedAnswers,
      duration: p.duration, mockAttemptId: p.mockAttemptId ?? null,
    };
    try {
      return await this.db.transaction(async (tx) => {
        const chargeRef = await this.credits.charge(p.userId, randomUUID(), tx);
        return tx.save(tx.create(Attempt, { ...row, chargeRef, status: AttemptStatus.SCORING, scoringStartedAt: new Date() }));
      });
    } catch (err) {
      if ((err as any)?.code === UNIQUE_VIOLATION) throw new ConflictException('Câu này đã được nộp');
      if (!(err instanceof NoCreditsException) || !opts.keepWithoutCredit) throw err;
      return this.attempts.save(this.attempts.create({ ...row, status: AttemptStatus.UNSCORED }));
    }
  }

  private async openMock(id: string, userId: string, questionId: string): Promise<MockTestAttempt> {
    const mock = await this.db.manager.findOne(MockTestAttempt, { where: { id, userId }, relations: ['mockTest'] });
    if (!mock) throw new NotFoundException('Không tìm thấy bài thi thử');
    if (mock.status !== MockTestAttemptStatus.IN_PROGRESS) throw new ConflictException('Bài thi đã nộp');
    if (!questionIds(mock.mockTest.sections).includes(questionId)) throw new BadRequestException('Câu này không thuộc đề thi');
    return mock;
  }

  // Scoring

  /**
   * Scores a saved answer again. The status change is a single conditional update, so a double click starts one run.
   * `free` is for editors.
   */
  async rescore(id: string, opts: { userId?: string; free?: boolean } = {}): Promise<{ id: string; status: AttemptStatus }> {
    const started = await this.db.transaction(async (tx) => {
      const [[row]] = await tx.query(
        `UPDATE attempts SET status = 'SCORING', "scoringStartedAt" = $4, "chargeRef" = NULL
         WHERE id = $1 AND ($2::uuid IS NULL OR "userId" = $2) AND status <> 'SCORING' AND ($3 OR ${CAN_RESCORE})
         RETURNING "userId"`, [id, opts.userId ?? null, !!opts.free, new Date()],
      );
      if (!row) return null;
      const chargeRef = opts.free ? null : await this.credits.charge(row.userId, randomUUID(), tx);
      await tx.update(Attempt, id, { chargeRef });
      return tx.findOne(Attempt, { where: { id }, relations: ['question'] });
    });
    if (!started) {
      const current = await this.attempts.findOne({ where: { id, ...(opts.userId && { userId: opts.userId }) }, select: ['id', 'status'] });
      if (!current) throw new NotFoundException('Không tìm thấy bài làm');
      return current;
    }
    this.enqueue(started, started.question);
    return { id, status: AttemptStatus.SCORING };
  }

  /** Starts every item of a mock test that is still waiting, until credits run out. */
  async scoreWaiting(mockAttemptId: string, userId: string): Promise<{ started: number; waiting: number }> {
    const waiting = await this.attempts.find({
      where: [
        { mockAttemptId, userId, status: AttemptStatus.UNSCORED },
        { mockAttemptId, userId, status: AttemptStatus.ERROR },
        { mockAttemptId, userId, status: AttemptStatus.SCORED, scoredBy: 'offline' },
      ],
      select: ['id'], order: { createdAt: 'ASC' },
    });
    let started = 0;
    for (const a of waiting) {
      try {
        await this.rescore(a.id, { userId });
        started++;
      } catch (err) {
        if (err instanceof NoCreditsException) break;
        throw err;
      }
    }
    return { started, waiting: waiting.length - started };
  }

  private enqueue(attempt: Attempt, question: Question) {
    this.queue.push(() => this.run(attempt, question));
    this.next();
  }

  private next() {
    while (this.running < MAX_PARALLEL && this.queue.length) {
      this.running++;
      this.queue.shift()().finally(() => { this.running--; this.next(); });
    }
  }

  private async run(attempt: Attempt, question: Question): Promise<void> {
    try {
      const audioBuffer = question.type.startsWith('SPEAKING_') ? await this.storage.getAudioData(attempt.id) : undefined;
      const r = await this.ai.score({ question, textAnswer: attempt.textAnswer, selectedAnswers: attempt.selectedAnswers, audioBuffer });
      const kept = await this.db.transaction(async (tx) => {
        const done = await tx.update(Attempt, this.thisRun(attempt), { ...columns(r), status: AttemptStatus.SCORED });
        if (done.affected && r.scoredBy === 'offline') await this.credits.refund(attempt.userId, attempt.chargeRef, 'AI gián đoạn, chỉ ước lượng thô', tx);
        return !!done.affected;
      });
      if (kept) await this.afterScoring(attempt.userId, attempt.mockAttemptId);
    } catch (err) {
      await this.fail(attempt, err).catch((e) => this.logger.error(`Could not record the failure of attempt ${attempt.id}: ${e}`));
    }
  }

  /** Matches only while the attempt still belongs to this run; a run that was timed out and refunded changes nothing. */
  private thisRun = (a: Attempt) => ({ id: a.id, status: AttemptStatus.SCORING, scoringStartedAt: a.scoringStartedAt });

  private async fail(attempt: Attempt, err: unknown) {
    this.logger.error(`Scoring attempt ${attempt.id} failed: ${err instanceof Error ? err.message : err}`);
    await this.db.transaction((tx) => this.markFailed(attempt, tx));
    if (attempt.mockAttemptId) await this.mockResults.refresh(attempt.mockAttemptId);
  }

  private async markFailed(attempt: Pick<Attempt, 'id' | 'userId' | 'chargeRef'>, tx: EntityManager) {
    const done = await tx.update(Attempt, { id: attempt.id, status: AttemptStatus.SCORING }, {
      status: AttemptStatus.ERROR, feedback: attempt.chargeRef ? 'Chưa chấm được, lượt chấm đã được hoàn lại. Bạn có thể chấm lại.' : 'Chưa chấm được. Bạn có thể chấm lại.',
    });
    if (done.affected) await this.credits.refund(attempt.userId, attempt.chargeRef, 'Chấm lỗi', tx);
  }

  /** Runs lost to a restart would stay "scoring" for ever and keep the credit. */
  private async failStale() {
    const stale: Attempt[] = await this.db.query(
      `SELECT id, "userId", "chargeRef", "mockAttemptId" FROM attempts
       WHERE status = 'SCORING' AND COALESCE("scoringStartedAt", "createdAt") < $1`, [new Date(Date.now() - STALE_AFTER_MS)],
    );
    for (const a of stale) {
      await this.db.transaction((tx) => this.markFailed(a, tx));
      if (a.mockAttemptId) await this.mockResults.refresh(a.mockAttemptId);
    }
    if (stale.length) this.logger.warn(`Marked ${stale.length} abandoned scoring runs as failed`);
  }

  private async afterScoring(userId: string, mockAttemptId: string | null) {
    await this.users.refreshScores(userId);
    await this.users.recordPracticeActivity(userId);
    if (mockAttemptId) await this.mockResults.refresh(mockAttemptId);
  }

  // Reading

  private async question(id: string): Promise<Question> {
    const q = id && (await this.questions.findOne({ where: { id } }));
    if (!q) throw new NotFoundException('Không tìm thấy câu hỏi');
    return q;
  }

  async getAttempt(id: string, userId: string) {
    const attempt = await this.attempts.findOne({
      where: { id, userId }, relations: ['question', 'mockAttempt'], select: { ...RESULT, mockAttempt: { id: true, status: true } },
    });
    if (!attempt) throw new NotFoundException('Không tìm thấy bài làm');
    if (attempt.mockAttempt?.status === MockTestAttemptStatus.IN_PROGRESS) delete attempt.question;
    return attempt;
  }

  getAttemptsByQuestion(questionId: string, userId: string) {
    return this.attempts.find({ where: { questionId, userId }, select: RESULT, order: { createdAt: 'DESC' }, take: 10 });
  }

  async pollScore(id: string, userId: string) {
    const attempt = await this.attempts.findOne({ where: { id, userId }, select: RESULT });
    if (!attempt) throw new NotFoundException('Không tìm thấy bài làm');
    return attempt;
  }

  async getAttemptAudio(id: string, userId?: string): Promise<Buffer | null> {
    if (!(await this.attempts.exists({ where: { id, ...(userId && { userId }) } }))) throw new NotFoundException('Không tìm thấy bài làm');
    return this.storage.getAudioData(id);
  }
}

const columns = (r: ScoreOutput) => ({
  totalScore: r.totalScore, maxScore: r.maxScore, scoreRatio: r.scoreRatio, scoreBreakdown: r.scoreBreakdown, feedback: r.feedback,
  tutorTip: r.tutorTip, wordErrors: r.wordErrors, vocabSuggestions: r.vocabSuggestions, transcription: r.transcription ?? null,
  evidence: r.evidence, scoredBy: r.scoredBy, rubricVersion: r.rubricVersion,
});
