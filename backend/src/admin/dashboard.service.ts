import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UserRole } from '../users/user.entity';
import { AdminContentService } from './content.service';
import { NEEDS_ATTENTION } from './reviews.service';

@Injectable()
export class AdminDashboardService {
  constructor(private db: DataSource, private content: AdminContentService) {}

  async overview(role: UserRole) {
    const isAdmin = role === UserRole.ADMIN;
    const [[n], daily, byType, problems] = await Promise.all([
      this.db.query(`
        SELECT (SELECT COUNT(*)::int FROM users) AS users,
               (SELECT COUNT(DISTINCT "userId")::int FROM attempts WHERE "createdAt" >= now() - interval '7 days') AS "activeWeek",
               (SELECT COUNT(*)::int FROM attempts WHERE "createdAt" >= now() - interval '7 days') AS "attemptsWeek",
               (SELECT COUNT(*)::int FROM attempts WHERE "createdAt" >= now() - interval '7 days' AND "scoredBy" = 'ai') AS "aiWeek",
               (SELECT COUNT(*)::int FROM mock_test_attempts WHERE status = 'COMPLETED' AND "completedAt" >= now() - interval '7 days') AS "mocksWeek",
               (SELECT COUNT(*)::int FROM payments WHERE status = 'pending') AS "pendingPayments",
               (SELECT COALESCE(SUM("amountVnd"), 0)::bigint FROM payments WHERE status = 'verified' AND "verifiedAt" >= now() - interval '30 days') AS "revenueMonth",
               (SELECT COUNT(*)::int FROM attempts a WHERE ${NEEDS_ATTENTION}) AS "needsReview",
               (SELECT COUNT(*)::int FROM questions WHERE NOT "isArchived") AS questions`),
      this.db.query(`
        SELECT to_char(d, 'YYYY-MM-DD') AS day, COUNT(a.id)::int AS attempts, COUNT(DISTINCT a."userId")::int AS users
        FROM generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') d
        LEFT JOIN attempts a ON a."createdAt" >= d AND a."createdAt" < d + interval '1 day'
        GROUP BY d ORDER BY d`),
      this.db.query(`
        SELECT q.type, COUNT(*)::int AS count FROM attempts a JOIN questions q ON q.id = a."questionId"
        WHERE a."createdAt" >= now() - interval '30 days' GROUP BY q.type ORDER BY count DESC`),
      this.content.problems(),
    ]);
    const { pendingPayments, revenueMonth, needsReview, ...numbers } = n;
    return {
      todo: { ...(isAdmin && { pendingPayments }), needsReview, brokenQuestions: problems.size },
      numbers: { ...numbers, ...(isAdmin && { revenueMonth: Number(revenueMonth) }) },
      daily, byType,
    };
  }
}
