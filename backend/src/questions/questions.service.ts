import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, SelectQueryBuilder } from 'typeorm';
import { Question, QuestionSkill, QuestionType, QuestionLevel } from './question.entity';
import { Attempt } from '../attempts/attempt.entity';

export interface QuestionListQuery {
  skill?: QuestionSkill;
  type?: QuestionType;
  level?: QuestionLevel;
  isTrending?: boolean;
  isRepeated?: boolean;
  bookmarked?: boolean;
  search?: string;
  withPosition?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question) private questionRepo: Repository<Question>,
    @InjectRepository(Attempt) private attemptRepo: Repository<Attempt>,
  ) {}

  /** Same filters as list view (RFIB/RWFIB code prefix, etc.) */
  private applyListFilters(
    qb: SelectQueryBuilder<Question>,
    query: Pick<QuestionListQuery, 'skill' | 'type' | 'level' | 'isTrending' | 'isRepeated' | 'search'>,
  ) {
    const { skill, type, level, isTrending, isRepeated, search } = query;
    qb.andWhere('q.isArchived = false');
    if (skill) qb.andWhere('q.skill = :skill', { skill });
    if (type) qb.andWhere('q.type = :type', { type });
    /** RFIB* = Reading FIB (kéo thả), RWFIB* = R&W FIB (dropdown) — lọc theo mã tránh trùng type trong DB làm lệch drawer */
    if (type === QuestionType.READING_FIB_R_W) {
      qb.andWhere('q.code ILIKE :rwfibCode', { rwfibCode: 'RWFIB%' });
    } else if (type === QuestionType.READING_FIB_R) {
      qb.andWhere('q.code ILIKE :rfibCode', { rfibCode: 'RFIB%' });
    }
    if (level) qb.andWhere('q.level = :level', { level });
    if (isTrending !== undefined) qb.andWhere('q.isTrending = :isTrending', { isTrending });
    if (isRepeated !== undefined) qb.andWhere('q.isRepeated = :isRepeated', { isRepeated });
    if (search) {
      const byVisibleText = (type?.startsWith('READING_') || type?.startsWith('WRITING_') ||
        type === QuestionType.SPEAKING_READ_ALOUD);
      const fields = byVisibleText
        ? '(q.title ILIKE :s OR q.code ILIKE :s OR q.content ILIKE :s)'
        : '(q.title ILIKE :s OR q.code ILIKE :s)';
      qb.andWhere(fields, { s: `%${search}%` });
    }
  }

  async findAll(query: QuestionListQuery, userId?: string) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(Math.max(1, Number(query.limit) || 50), 100); // Cap at 100 max

    const qb = this.questionRepo.createQueryBuilder('q');
    this.applyListFilters(qb, query);

    qb.orderBy('q.code', 'ASC').addOrderBy('q.id', 'ASC');
    qb.skip((page - 1) * limit).take(limit);

    const [questions, total] = await qb.getManyAndCount();

    let questionsWithScore = userId ? await this.withLatestScore(questions, userId) : questions;

    if (query.withPosition === 'true' && query.type && questions.length > 0) {
      // Rank against the complete question type before search, difficulty or pagination.
      const ranked = this.questionRepo.createQueryBuilder('q')
        .select('q.id', 'id')
        .addSelect('ROW_NUMBER() OVER (ORDER BY q.code ASC, q.id ASC)', 'position');
      this.applyListFilters(ranked, { type: query.type, skill: query.skill });
      const positions = await this.questionRepo.manager.createQueryBuilder()
        .select('ranked.id', 'id')
        .addSelect('ranked.position', 'position')
        .from(`(${ranked.getQuery()})`, 'ranked')
        .where('ranked.id IN (:...questionIds)', { questionIds: questions.map((question) => question.id) })
        .setParameters(ranked.getParameters())
        .getRawMany<{ id: string; position: string }>();
      const positionById = new Map(positions.map(({ id, position }) => [id, Number(position)]));
      questionsWithScore = questionsWithScore.map((question) => ({
        ...question,
        position: positionById.get(question.id),
      }));
    }

    return {
      data: questionsWithScore,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * One random question matching list filters (same as GET /questions?type=&skill=).
   */
  async findRandom(query: Pick<QuestionListQuery, 'skill' | 'type' | 'level'>, userId?: string) {
    if (!query.type && !query.skill) {
      throw new BadRequestException('Query parameter "type" or "skill" is required');
    }

    const qb = this.questionRepo.createQueryBuilder('q');
    this.applyListFilters(qb, query);

    const q = await qb.orderBy('RANDOM()').limit(1).getOne();
    if (!q) {
      throw new NotFoundException('No question matches the filters');
    }

    return userId ? (await this.withLatestScore([q], userId))[0] : q;
  }

  private async withLatestScore<T extends Question>(questions: T[], userId: string) {
    const rows = questions.length
      ? await this.attemptRepo.query(
          `SELECT DISTINCT ON ("questionId") "questionId", "totalScore", "maxScore", "scoreRatio" FROM attempts
           WHERE "userId" = $1 AND "questionId" = ANY($2) AND status = 'SCORED' ORDER BY "questionId", "createdAt" DESC`,
          [userId, questions.map((q) => q.id)],
        )
      : [];
    const latest = new Map<string, any>(rows.map((r) => [r.questionId, r]));
    return questions.map((q) => {
      const a = latest.get(q.id);
      return a ? { ...q, latestScore: a.totalScore, latestMaxScore: a.maxScore, latestRatio: a.scoreRatio } : { ...q };
    });
  }

  async findOne(id: string) {
    const q = await this.questionRepo.findOne({ where: { id } });
    if (!q) {
      // Try by code
      const byCode = await this.questionRepo.findOne({ where: { code: id } });
      if (!byCode) throw new NotFoundException('Question not found');
      return byCode;
    }
    return q;
  }

  async getSkillProgress(skill: QuestionSkill, userId: string) {
    // An answer counts as done whatever its scoring status, so slow scoring does not lower the number.
    const rows: { type: string; total: number; done: number }[] = await this.questionRepo.query(
      `SELECT q.type, COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM attempts a WHERE a."questionId" = q.id AND a."userId" = $2))::int AS done
       FROM questions q WHERE q.skill::text = $1 AND NOT q."isArchived" GROUP BY q.type`, [skill, userId],
    );
    return Object.fromEntries(rows.map(({ type, total, done }) => [type, { total, done }]));
  }

  async findByIds(ids: string[]) {
    if (!ids.length) return [];
    return this.questionRepo.findBy({ id: In(ids) });
  }

  async getAdjacentQuestion(currentCode: string, direction: 'prev' | 'next', type: QuestionType) {
    const questions = await this.questionRepo.find({
      where: { type, isArchived: false },
      order: { code: 'ASC' },
      select: ['id', 'code'],
    });
    const fibFiltered = questions.filter((q) => {
      if (type === QuestionType.READING_FIB_R_W) return /^RWFIB/i.test(q.code);
      if (type === QuestionType.READING_FIB_R) return /^RFIB/i.test(q.code);
      return true;
    });
    // Sắp xếp tự nhiên (RFIB2 trước RFIB10) — order SQL theo chuỗi không đủ với mã số trong code.
    const sorted = [...fibFiltered].sort((a, b) =>
      a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' }),
    );
    const idx = sorted.findIndex((q) => q.code === currentCode);
    if (direction === 'prev' && idx > 0) return sorted[idx - 1];
    if (direction === 'next' && idx < sorted.length - 1) return sorted[idx + 1];
    return null;
  }
}
