import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { User, UserRole } from './user.entity';
import { Attempt, AttemptStatus } from '../attempts/attempt.entity';
import { QuestionSkill, QuestionType } from '../questions/question.entity';
import { estimate, SkillKey } from '../scoring/rubric';
import { UpdateProfileDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Attempt) private attemptRepo: Repository<Attempt>,
  ) {}

  async getProfile(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    const { password, ...rest } = user;
    return rest;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    await this.userRepo.update(userId, { fullName: dto.fullName, avatarUrl: dto.avatarUrl });
    return this.getProfile(userId);
  }

  async recordSuccessfulLogin(userId: string) {
    const now = new Date();
    await this.touch(userId, now);
    await this.userRepo.update(userId, { loginCount: () => '"loginCount" + 1', lastLoginAt: now });
  }

  /** Called when an answer has been scored. */
  recordPracticeActivity(userId: string) {
    return this.touch(userId, new Date());
  }

  /** Streak counts calendar days in Vietnam. */
  private async touch(userId: string, now: Date) {
    const user = await this.userRepo.findOne({ where: { id: userId }, select: ['id', 'streakDays', 'lastActiveAt'] });
    if (!user) return;
    const day = (d: Date) => Math.floor((d.getTime() + 7 * 3_600_000) / 86_400_000);
    const gap = user.lastActiveAt ? day(now) - day(user.lastActiveAt) : Infinity;
    await this.userRepo.update(userId, { lastActiveAt: now, streakDays: gap <= 0 ? Math.max(1, user.streakDays) : gap === 1 ? user.streakDays + 1 : 1 });
  }

  /** One row per question type: how many answers were scored and their average share of the points. */
  private ratiosByType(userId: string): Promise<{ type: QuestionType; skill: QuestionSkill; count: number; ratio: number | null }[]> {
    return this.attemptRepo.query(
      `SELECT q.type, q.skill, COUNT(*)::int AS count, AVG(a."scoreRatio") AS ratio
       FROM attempts a JOIN questions q ON q.id = a."questionId"
       WHERE a."userId" = $1 AND a.status = 'SCORED' GROUP BY q.type, q.skill`, [userId],
    );
  }

  /** Stored on the user for the leaderboard and the admin list. */
  async refreshScores(userId: string) {
    const rows = await this.ratiosByType(userId);
    const scores = estimate(rows.filter((r) => r.ratio !== null));
    await this.userRepo.update(userId, { totalAttempts: rows.reduce((n, r) => n + r.count, 0), averageScore: scores.overall ?? 0 });
  }

  async getStats(userId: string) {
    const [rows, user, recent] = await Promise.all([
      this.ratiosByType(userId),
      this.userRepo.findOneOrFail({ where: { id: userId } }),
      this.attemptRepo.find({
        where: { userId, status: AttemptStatus.SCORED }, relations: ['question'], order: { createdAt: 'DESC' }, take: 10,
        select: { id: true, totalScore: true, maxScore: true, scoreRatio: true, status: true, createdAt: true, question: { id: true, code: true, type: true, skill: true } },
      }),
    ]);
    const scores = estimate(rows.filter((r) => r.ratio !== null));
    const skillStats = Object.fromEntries(Object.values(QuestionSkill).map((skill) => [skill, {
      count: rows.filter((r) => r.skill === skill).reduce((n, r) => n + r.count, 0),
      avgScore: scores[skill.toLowerCase() as SkillKey],
    }]));
    return {
      totalAttempts: rows.reduce((n, r) => n + r.count, 0),
      avgScore: scores.overall,
      streakDays: user.streakDays,
      plan: user.plan,
      skillStats,
      recentAttempts: recent.map((a) => ({
        id: a.id, questionCode: a.question?.code, questionType: a.question?.type, skill: a.question?.skill,
        score: a.totalScore, maxScore: a.maxScore, scoreRatio: a.scoreRatio, status: a.status, createdAt: a.createdAt,
      })),
    };
  }

  async getLeaderboard() {
    return this.userRepo.find({
      where: { isActive: true, role: UserRole.USER, averageScore: MoreThan(0) },
      select: ['id', 'fullName', 'avatarUrl', 'averageScore', 'totalAttempts', 'streakDays'],
      order: { averageScore: 'DESC' },
      take: 20,
    });
  }

  async deleteAccount(userId: string): Promise<void> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    await this.userRepo.remove(user);
  }
}
