import api from '../api';
import type { Attempt, CreditPack, LedgerEntry, MockResult, MockTest, MockTestAttempt, Payment, Question, QuestionType, SkillScores, User } from '../types';

export interface Page<T> { data: T[]; total: number; page: number; limit: number }
export type Problem = 'audio' | 'image' | 'content' | 'options' | 'answer' | 'missing';
export type Person = Pick<User, 'id' | 'fullName' | 'email'>;

export type AdminQuestion = Question & { problems: Problem[]; isArchived: boolean };
export interface TestItem { id: string; code: string | null; type: QuestionType | null; title?: string | null; problems: Problem[] }
export interface CountGap { type: QuestionType; count: number; min: number; max: number }
export type AdminTest = MockTest & { isActive: boolean; isArchived: boolean; items: TestItem[]; structure: CountGap[]; creditsNeeded: number };
export interface TestDraft { sections: MockTest['sections']; items: TestItem[]; missing: CountGap[]; durationMinutes: number }

export interface ReviewRow extends Attempt { user: Person; question: Pick<Question, 'id' | 'code' | 'type' | 'title'>; mockAttemptId?: string | null }
export interface ScoreReview { id: string; reviewerName: string; reason: string; before: Partial<Attempt> | null; after: Partial<Attempt> | null; createdAt: string }
export interface ReviewDetail extends Attempt { user: Person; question: Question; hasAudio: boolean; traits: Record<string, number> | null; reviews: ScoreReview[]; mockAttemptId?: string | null; rubricVersion?: string | null }
export type MockRow = MockTestAttempt & { user: Person };
export type MockReport = MockRow & { legacy: boolean; result: MockResult | null };

export interface AdminUser extends User { isActive: boolean; premiumUntil?: string | null; scoringCredits: number; loginCount: number; lastLoginAt?: string | null; createdAt: string }
export interface UserDetail {
  user: AdminUser;
  stats: { totalAttempts: number; avgScore: number | null; streakDays: number; skillStats: Record<string, { count: number; avgScore: number | null }> };
  ledger: LedgerEntry[];
  mocks: (MockTestAttempt & { sectionScores?: SkillScores | null })[];
}
export interface Dashboard {
  todo: { pendingPayments?: number; needsReview: number; brokenQuestions: number };
  numbers: { users: number; activeWeek: number; attemptsWeek: number; aiWeek: number; mocksWeek: number; questions: number; revenueMonth?: number };
  daily: { day: string; attempts: number; users: number }[];
  byType: { type: QuestionType; count: number }[];
}
export type PaymentRow = Payment & { user: Person };
export type LedgerRow = LedgerEntry & { user: Person };
export interface AuditRow { id: string; actorEmail: string; action: string; target: string; detail?: Record<string, any> | null; createdAt: string }
export interface ImportReport { report: { row: number; code: string; action: 'create' | 'update' | 'error'; errors: string[] }[]; saved: boolean }
export interface Packs { bankReady: boolean; packs: CreditPack[] }

type Params = Record<string, string | number | boolean | undefined>;
export const get = <T>(path: string, params?: Params): Promise<T> => api.get(`/admin/${path}`, { params }).then((r) => r.data);
export const send = <T>(method: 'post' | 'put' | 'patch' | 'delete', path: string, data?: unknown): Promise<T> =>
  api.request({ method, url: `/admin/${path}`, data, timeout: 120_000 }).then((r) => r.data);
export const getAudio = (attemptId: string): Promise<Blob> => api.get(`/admin/reviews/${attemptId}/audio`, { responseType: 'blob' }).then((r) => r.data);
