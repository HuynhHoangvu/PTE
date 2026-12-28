import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Attempt, AttemptStatus } from '../attempts/attempt.entity';
import { AttemptsService } from '../attempts/attempts.service';
import { Actor, AuditService } from '../audit/audit.service';
import { MockResultService } from '../mock-test/mock-result.service';
import { MockTestAttempt } from '../mock-test/mock-test.entity';
import { needsAi, RULES, RUBRIC_VERSION, ScoredTraits, totalTraits } from '../scoring/rubric';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { EditScoreDto, PageQuery, ReviewListQuery } from './admin.dto';
import { ScoreReview } from './score-review.entity';

/** Marks a person should look at. */
export const NEEDS_ATTENTION = `(a.status = 'ERROR' OR a."scoredBy" = 'offline' OR a.evidence->'content'->>'needsReview' = 'true')`;

@Injectable()
export class AdminReviewsService {
  constructor(
    @InjectRepository(Attempt) private attempts: Repository<Attempt>,
    @InjectRepository(ScoreReview) private reviews: Repository<ScoreReview>,
    @InjectRepository(MockTestAttempt) private mocks: Repository<MockTestAttempt>,
    @InjectRepository(User) private users: Repository<User>,
    private db: DataSource,
    private scoring: AttemptsService,
    private results: MockResultService,
    private stats: UsersService,
    private audit: AuditService,
  ) {}

  async list(q: ReviewListQuery) {
    const qb = this.attempts.createQueryBuilder('a').innerJoin('a.user', 'u').innerJoin('a.question', 'q')
      .select(['a.id', 'a.status', 'a.totalScore', 'a.maxScore', 'a.scoreRatio', 'a.scoredBy', 'a.feedback', 'a.mockAttemptId', 'a.createdAt',
        'u.id', 'u.fullName', 'u.email', 'q.id', 'q.code', 'q.type', 'q.title'])
      .orderBy('a.createdAt', 'DESC').skip((q.page - 1) * q.limit).take(q.limit);
    if (q.view === 'attention') qb.andWhere(NEEDS_ATTENTION);
    if (q.view === 'reviewed') qb.andWhere('EXISTS (SELECT 1 FROM score_reviews r WHERE r."attemptId" = a.id)');
    if (q.type) qb.andWhere('q.type = :type', { type: q.type });
    if (q.userId) qb.andWhere('a.userId = :userId', { userId: q.userId });
    if (q.search) qb.andWhere('(u.email ILIKE :s OR u.fullName ILIKE :s OR q.code ILIKE :s)', { s: `%${q.search}%` });
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: q.page, limit: q.limit };
  }

  async detail(id: string) {
    const attempt = await this.attempts.findOne({ where: { id }, relations: ['question'] });
    if (!attempt) throw new NotFoundException('Không tìm thấy bài làm');
    const { audioData, chargeRef, ...rest } = attempt;
    return {
      ...rest, user: await this.users.findOne({ where: { id: attempt.userId }, select: ['id', 'fullName', 'email'] }),
      hasAudio: !!(audioData?.length || attempt.audioUrl), traits: RULES[attempt.question.type].traits ?? null,
      reviews: await this.reviews.find({ where: { attemptId: id }, order: { createdAt: 'DESC' } }),
    };
  }

  private marks = (a: Attempt) => ({
    status: a.status, totalScore: a.totalScore, maxScore: a.maxScore, scoreBreakdown: a.scoreBreakdown, scoredBy: a.scoredBy,
    rubricVersion: a.rubricVersion, evidence: a.evidence, feedback: a.feedback,
  });

  private async record(attempt: Attempt, actor: Actor, reason: string, after: Record<string, any> | null) {
    const reviewer = await this.users.findOneByOrFail({ id: actor.userId });
    return { attemptId: attempt.id, reviewerId: actor.userId, reviewerName: reviewer.fullName, reason, before: this.marks(attempt), after };
  }

  async edit(id: string, dto: EditScoreDto, actor: Actor) {
    const attempt = await this.attempts.findOne({ where: { id }, relations: ['question'] });
    if (!attempt) throw new NotFoundException('Không tìm thấy bài làm');
    if (attempt.status === AttemptStatus.SCORING) throw new ConflictException('Bài đang được chấm, hãy đợi xong');

    const type = attempt.question.type;
    let r: ScoredTraits;
    if (needsAi(type)) {
      const missing = Object.keys(RULES[type].traits).filter((k) => typeof dto.traits[k] !== 'number' || dto.traits[k] < 0 || dto.traits[k] > RULES[type].traits[k]);
      if (missing.length) throw new BadRequestException(`Điểm chưa hợp lệ ở tiêu chí: ${missing.join(', ')}`);
      r = totalTraits(type, dto.traits);
    } else {
      const points = dto.traits.content;
      if (!attempt.maxScore) throw new BadRequestException('Bài cũ này không lưu điểm tối đa nên không sửa được');
      if (typeof points !== 'number' || points < 0 || points > attempt.maxScore) throw new BadRequestException(`Điểm phải từ 0 đến ${attempt.maxScore}`);
      r = { totalScore: points, maxScore: attempt.maxScore, scoreBreakdown: { ...attempt.scoreBreakdown, content: points, content_max: attempt.maxScore } };
    }

    const after = { status: AttemptStatus.SCORED, totalScore: r.totalScore, maxScore: r.maxScore, scoreRatio: r.totalScore / r.maxScore, scoreBreakdown: r.scoreBreakdown, scoredBy: 'human', rubricVersion: RUBRIC_VERSION };
    const review = await this.record(attempt, actor, dto.reason, after);
    await this.db.transaction(async (tx) => {
      const done = await tx.update(Attempt, { id, status: attempt.status }, after);
      if (!done.affected) throw new ConflictException('Bài vừa thay đổi, hãy tải lại');
      await tx.save(ScoreReview, review);
    });
    await this.stats.refreshScores(attempt.userId);
    if (attempt.mockAttemptId) await this.results.refresh(attempt.mockAttemptId);
    await this.audit.log(actor, 'score.edit', attempt.question.code, { attemptId: id, from: attempt.totalScore, to: r.totalScore, reason: dto.reason });
    return this.detail(id);
  }

  /** Runs the scorer again without using the learner's credits. */
  async rescore(id: string, reason: string, actor: Actor) {
    const attempt = await this.attempts.findOne({ where: { id }, relations: ['question'] });
    if (!attempt) throw new NotFoundException('Không tìm thấy bài làm');
    if (attempt.status === AttemptStatus.SCORING) throw new ConflictException('Bài đang được chấm, hãy đợi xong');
    await this.reviews.save(await this.record(attempt, actor, reason, null));
    await this.scoring.rescore(id, { free: true });
    await this.audit.log(actor, 'score.rescore', attempt.question.code, { attemptId: id, reason });
    return this.detail(id);
  }

  audio(id: string) {
    return this.scoring.getAttemptAudio(id);
  }

  async listMocks(q: PageQuery & { userId?: string }) {
    const qb = this.mocks.createQueryBuilder('m').innerJoin('m.user', 'u').innerJoin('m.mockTest', 't')
      .select(['m.id', 'm.status', 'm.totalScore', 'm.sectionScores', 'm.rubricVersion', 'm.createdAt', 'm.completedAt', 'u.id', 'u.fullName', 'u.email', 't.id', 't.code', 't.title'])
      .orderBy('m.createdAt', 'DESC').skip((q.page - 1) * q.limit).take(q.limit);
    if (q.search) qb.andWhere('(u.email ILIKE :s OR u.fullName ILIKE :s OR t.code ILIKE :s)', { s: `%${q.search}%` });
    if (q.userId) qb.andWhere('m.userId = :userId', { userId: q.userId });
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: q.page, limit: q.limit };
  }

  async mock(id: string) {
    const r = await this.results.get(id);
    return { ...r, user: await this.users.findOne({ where: { id: r.userId }, select: ['id', 'fullName', 'email'] }) };
  }
}
