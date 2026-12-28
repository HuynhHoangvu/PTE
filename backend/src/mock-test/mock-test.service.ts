import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isUUID } from 'class-validator';
import { DataSource, EntityManager, In, IsNull, Repository } from 'typeorm';
import { Attempt, AttemptStatus } from '../attempts/attempt.entity';
import { AttemptsService } from '../attempts/attempts.service';
import { Question } from '../questions/question.entity';
import { scoreObjective } from '../scoring/objective';
import { examView, itemProblems } from '../scoring/readiness';
import { needsAi, RUBRIC_VERSION } from '../scoring/rubric';
import { UsersService } from '../users/users.service';
import { MockProgressDto } from './mock-test.dto';
import { MockTest, MockTestAttempt, MockTestAttemptStatus } from './mock-test.entity';
import { MockResultService, questionIds } from './mock-result.service';

const hasContent = (answer: unknown): boolean =>
  typeof answer === 'string' ? answer.trim() !== ''
  : Array.isArray(answer) ? answer.length > 0
  : answer !== null && typeof answer === 'object' ? Object.values(answer).some((v) => String(v ?? '').trim() !== '')
  : answer !== undefined && answer !== null;

@Injectable()
export class MockTestService {
  constructor(
    @InjectRepository(MockTest) private tests: Repository<MockTest>,
    @InjectRepository(MockTestAttempt) private mocks: Repository<MockTestAttempt>,
    @InjectRepository(Question) private questions: Repository<Question>,
    private db: DataSource,
    private attempts: AttemptsService,
    private results: MockResultService,
    private users: UsersService,
  ) {}

  /** Each test also says how many questions it has and how many scoring credits a full run uses. */
  async findAll() {
    const tests = await this.tests.find({ where: { isActive: true, isArchived: false }, order: { code: 'ASC' } });
    const ids = [...new Set(tests.flatMap((t) => questionIds(t.sections)))];
    const types = new Map((ids.length ? await this.questions.find({ where: { id: In(ids) }, select: ['id', 'type'] }) : []).map((q) => [q.id, q.type]));
    return tests.map((t) => {
      const present = questionIds(t.sections).filter((id) => types.has(id));
      return { ...t, questionCount: present.length, creditsNeeded: present.filter((id) => needsAi(types.get(id))).length };
    });
  }

  async findOne(id: string) {
    const test = await this.tests.findOne({ where: { id, isArchived: false } });
    if (!test) throw new NotFoundException('Không tìm thấy đề thi thử');
    return test;
  }

  getHistory(userId: string) {
    return this.mocks.find({
      where: { userId }, relations: ['mockTest'], order: { createdAt: 'DESC' },
      select: {
        id: true, mockTestId: true, status: true, totalScore: true, sectionScores: true, rubricVersion: true, startedAt: true, completedAt: true, createdAt: true,
        mockTest: { id: true, code: true, title: true },
      },
    });
  }

  async startAttempt(userId: string, mockTestId: string) {
    const running = await this.mocks.findOne({ where: { userId, mockTestId, status: MockTestAttemptStatus.IN_PROGRESS }, order: { createdAt: 'DESC' } });
    // A test that was archived meanwhile can still be finished.
    const mockTest = running ? await this.tests.findOneByOrFail({ id: mockTestId }) : await this.findOne(mockTestId);
    const attempt = running ?? await this.mocks.save(this.mocks.create({
      userId, mockTestId, startedAt: new Date(), timeRemainingSeconds: mockTest.durationMinutes * 60,
    }));

    const ids = questionIds(mockTest.sections);
    const usable = new Map((await this.questions.findBy({ id: In(ids) })).filter((q) => !itemProblems(q).length).map((q) => [q.id, q]));
    const keep = (list: string[] = []) => list.filter((id) => usable.has(id));
    const { speaking, writing, reading, listening } = mockTest.sections;
    return {
      attempt,
      mockTest: { ...mockTest, sections: { speaking: keep(speaking), writing: keep(writing), reading: keep(reading), listening: keep(listening) } },
      questions: ids.flatMap((id) => (usable.has(id) ? [examView(usable.get(id))] : [])),
      resumed: !!running,
    };
  }

  async saveProgress(id: string, userId: string, body: MockProgressDto) {
    const attempt = await this.mocks.findOne({ where: { id, userId } });
    if (!attempt) throw new NotFoundException('Không tìm thấy bài thi thử');
    await this.mocks.update({ id, userId, status: MockTestAttemptStatus.IN_PROGRESS }, {
      answers: { ...attempt.answers, ...body.answers },
      currentQuestionIndex: body.currentQuestionIndex ?? attempt.currentQuestionIndex,
      timeRemainingSeconds: body.timeRemainingSeconds ?? attempt.timeRemainingSeconds,
    });
    return { saved: true };
  }

  /** Closes the test and stores one attempt per answer in one transaction, then sends the AI items for scoring. */
  async submitAttempt(id: string, userId: string, progress: MockProgressDto = {}) {
    const mock = await this.mocks.findOne({ where: { id, userId }, relations: ['mockTest'] });
    if (!mock) throw new NotFoundException('Không tìm thấy bài thi thử');
    if (mock.status === MockTestAttemptStatus.COMPLETED) return { attemptId: id };

    const answers = { ...mock.answers, ...progress.answers };
    const items = (await this.questions.findBy({ id: In(questionIds(mock.mockTest.sections)) })).filter((q) => !itemProblems(q).length);

    const submitted = await this.db.transaction(async (tx) => {
      const closed = await tx.update(MockTestAttempt, { id, userId, status: MockTestAttemptStatus.IN_PROGRESS }, {
        answers, status: MockTestAttemptStatus.COMPLETED, completedAt: new Date(), rubricVersion: RUBRIC_VERSION,
        currentQuestionIndex: progress.currentQuestionIndex ?? mock.currentQuestionIndex,
        timeRemainingSeconds: progress.timeRemainingSeconds ?? mock.timeRemainingSeconds,
      });
      if (!closed.affected) return false;
      for (const q of items) if (hasContent(answers[q.id])) await this.storeAnswer(tx, mock, q, answers[q.id]);
      return true;
    });
    if (!submitted) {
      const now = await this.mocks.findOneBy({ id, userId });
      if (now?.status === MockTestAttemptStatus.COMPLETED) return { attemptId: id };
      throw new ConflictException('Bài thi không còn mở');
    }

    const { waiting } = await this.attempts.scoreWaiting(id, userId);
    await this.results.refresh(id);
    await this.users.refreshScores(userId);
    return { attemptId: id, waitingForCredits: waiting };
  }

  private async storeAnswer(tx: EntityManager, mock: MockTestAttempt, q: Question, answer: any) {
    if (q.type.startsWith('SPEAKING_')) {
      // Older app versions record without naming the mock test; attach those recordings here.
      if (typeof answer?.attemptId === 'string' && isUUID(answer.attemptId) && !(await tx.existsBy(Attempt, { mockAttemptId: mock.id, questionId: q.id }))) {
        await tx.update(Attempt, { id: answer.attemptId, userId: mock.userId, questionId: q.id, mockAttemptId: IsNull() }, { mockAttemptId: mock.id });
      }
      return;
    }
    const base = { userId: mock.userId, questionId: q.id, mockAttemptId: mock.id, ...(typeof answer === 'string' ? { textAnswer: answer } : { selectedAnswers: answer }) };
    if (needsAi(q.type)) {
      await tx.insert(Attempt, { ...base, status: AttemptStatus.UNSCORED });
      return;
    }
    const r = scoreObjective(q, base);
    await tx.insert(Attempt, {
      ...base, status: AttemptStatus.SCORED, totalScore: r.totalScore, maxScore: r.maxScore, scoreRatio: r.totalScore / r.maxScore,
      scoreBreakdown: r.scoreBreakdown, feedback: r.feedback, scoredBy: 'code', rubricVersion: RUBRIC_VERSION,
    });
  }

  async scoreWaiting(id: string, userId: string) {
    if (!(await this.mocks.existsBy({ id, userId, status: MockTestAttemptStatus.COMPLETED }))) throw new NotFoundException('Không tìm thấy bài thi thử');
    const r = await this.attempts.scoreWaiting(id, userId);
    await this.results.refresh(id);
    return r;
  }
}
