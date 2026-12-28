import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { Attempt, AttemptStatus } from '../attempts/attempt.entity';
import { Question, QuestionType } from '../questions/question.entity';
import { itemProblems } from '../scoring/readiness';
import { estimate, needsAi, RULES, RUBRIC_VERSION, SkillKey } from '../scoring/rubric';
import { MockTest, MockTestAttempt, MockTestAttemptStatus } from './mock-test.entity';

export type ItemStatus = 'SCORED' | 'SCORING' | 'UNSCORED' | 'ERROR' | 'UNANSWERED' | 'EXCLUDED';

export const questionIds = (sections: MockTest['sections']): string[] => [
  ...new Set([sections.speaking, sections.writing, sections.reading, sections.listening].flatMap((s) => s ?? [])),
];

@Injectable()
export class MockResultService {
  constructor(private db: DataSource) {}

  /** Items in test order. Items that cannot be marked are listed but left out of the estimate. */
  async build(mock: MockTestAttempt, tx: EntityManager = this.db.manager) {
    const ids = questionIds(mock.mockTest.sections);
    const found = new Map((await tx.findBy(Question, { id: In(ids) })).map((q) => [q.id, q]));
    const rows = await tx.find(Attempt, {
      where: { mockAttemptId: mock.id },
      select: ['id', 'questionId', 'status', 'totalScore', 'maxScore', 'scoreRatio', 'scoredBy'],
    });
    const byQuestion = new Map(rows.map((a) => [a.questionId, a]));

    const items = ids.flatMap((id) => {
      const q = found.get(id);
      if (!q) return [];
      const a = byQuestion.get(id);
      const status: ItemStatus = itemProblems(q).length && a?.status !== AttemptStatus.SCORED
        ? 'EXCLUDED'
        : !a ? 'UNANSWERED'
        : a.status === AttemptStatus.PENDING ? 'SCORING'
        : a.status === AttemptStatus.SCORED && a.scoreRatio == null ? 'ERROR'
        : a.status;
      return [{
        questionId: id, code: q.code, type: q.type, skill: q.skill, title: q.title, needsAi: needsAi(q.type),
        attemptId: a?.id ?? null, status, totalScore: a?.totalScore ?? null, maxScore: a?.maxScore ?? null,
        ratio: status === 'SCORED' ? a.scoreRatio : status === 'UNANSWERED' ? 0 : null,
      }];
    });

    const waiting = items.filter((i) => ['SCORING', 'UNSCORED', 'ERROR'].includes(i.status));
    const scores = estimate(items.filter((i) => i.ratio !== null) as { type: QuestionType; ratio: number }[]);
    const partialSkills = [...new Set(waiting.flatMap((i) => RULES[i.type].skills))] as SkillKey[];
    const count = (s: ItemStatus) => items.filter((i) => i.status === s).length;
    return {
      items, scores, partialSkills, complete: waiting.length === 0,
      counts: { scoring: count('SCORING'), unscored: count('UNSCORED'), failed: count('ERROR'), unanswered: count('UNANSWERED'), excluded: count('EXCLUDED') },
    };
  }

  /** Recomputes the stored totals. Call after any item of a finished mock test changes. */
  async refresh(mockAttemptId: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      // Two items can finish together; the lock makes the later one see both.
      await tx.query('SELECT 1 FROM mock_test_attempts WHERE id = $1 FOR UPDATE', [mockAttemptId]);
      const mock = await tx.findOne(MockTestAttempt, { where: { id: mockAttemptId }, relations: ['mockTest'] });
      if (!mock || mock.status !== MockTestAttemptStatus.COMPLETED) return;
      const { scores, complete } = await this.build(mock, tx);
      const { overall, ...sections } = scores;
      await tx.update(MockTestAttempt, mock.id, { totalScore: complete ? overall : null, sectionScores: sections, rubricVersion: RUBRIC_VERSION });
    });
  }

  async get(mockAttemptId: string, userId?: string) {
    const mock = await this.db.manager.findOne(MockTestAttempt, { where: { id: mockAttemptId, ...(userId && { userId }) }, relations: ['mockTest'] });
    if (!mock) throw new NotFoundException('Không tìm thấy bài thi thử');
    const { answers, ...rest } = mock;
    // Results from before items were stored: show the saved numbers, there is nothing to recompute.
    if (mock.status !== MockTestAttemptStatus.COMPLETED || !mock.rubricVersion) return { ...rest, legacy: mock.status === MockTestAttemptStatus.COMPLETED, result: null };
    return { ...rest, legacy: false, result: await this.build(mock) };
  }
}
