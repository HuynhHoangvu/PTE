import { MigrationInterface, QueryRunner } from 'typeorm';
import { estimate } from '../../scoring/rubric';
import { QuestionType } from '../../questions/question.entity';

export class ScoringAndCredits1798400001000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "mock_test_attempts" DROP CONSTRAINT "FK_799f2e933dd22e0562fdd2f2232"`);
    await q.query(`ALTER TABLE "attempts" DROP CONSTRAINT "FK_933820fe6e79d3719bed2cf80a7"`);
    await q.query(`CREATE TABLE "credit_packs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "credits" integer NOT NULL, "amountVnd" integer NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "sortOrder" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_5d85296f6c8b5db55dcbf5089c2" PRIMARY KEY ("id"))`);
    await q.query(`CREATE TABLE "credit_ledger" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "delta" integer NOT NULL, "balance" integer NOT NULL, "reason" character varying NOT NULL, "ref" character varying NOT NULL, "note" text, "actorId" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_f4e027c4ed7220b70f7756cba1c" UNIQUE ("ref"), CONSTRAINT "PK_7ff08f655cf2f4d118c116571db" PRIMARY KEY ("id"))`);
    await q.query(`CREATE INDEX "IDX_credit_ledger_user" ON "credit_ledger" ("userId", "createdAt")`);
    await q.query(`CREATE TABLE "score_reviews" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "attemptId" uuid NOT NULL, "reviewerId" uuid NOT NULL, "reviewerName" character varying NOT NULL, "reason" text NOT NULL, "before" jsonb, "after" jsonb, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_63a9e82552645e76622b2116a22" PRIMARY KEY ("id"))`);
    await q.query(`CREATE INDEX "IDX_score_reviews_attempt" ON "score_reviews" ("attemptId")`);
    await q.query(`CREATE TABLE "audit_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "actorId" uuid NOT NULL, "actorEmail" character varying NOT NULL, "action" character varying NOT NULL, "target" character varying NOT NULL, "detail" jsonb, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY ("id"))`);
    await q.query(`CREATE INDEX "IDX_audit_logs_created" ON "audit_logs" ("createdAt")`);
    await q.query(`ALTER TABLE "questions" ADD "transcript" text`);
    await q.query(`ALTER TABLE "questions" ADD "isArchived" boolean NOT NULL DEFAULT false`);
    await q.query(`ALTER TABLE "mock_tests" ADD "isArchived" boolean NOT NULL DEFAULT false`);
    await q.query(`ALTER TABLE "mock_test_attempts" ADD "rubricVersion" character varying`);
    await q.query(`ALTER TABLE "attempts" ADD "maxScore" double precision`);
    await q.query(`ALTER TABLE "attempts" ADD "scoreRatio" double precision`);
    await q.query(`ALTER TABLE "attempts" ADD "rubricVersion" character varying`);
    await q.query(`ALTER TABLE "attempts" ADD "scoredBy" character varying`);
    await q.query(`ALTER TABLE "attempts" ADD "evidence" jsonb`);
    await q.query(`ALTER TABLE "attempts" ADD "mockAttemptId" uuid`);
    await q.query(`ALTER TABLE "attempts" ADD "chargeRef" character varying`);
    await q.query(`ALTER TABLE "attempts" ADD "scoringStartedAt" TIMESTAMP`);
    await q.query(`ALTER TABLE "users" ADD "scoringCredits" integer NOT NULL DEFAULT '10'`);
    await q.query(`ALTER TABLE "payments" ADD "credits" integer`);
    await q.query(`ALTER TABLE "payments" ADD "packId" uuid`);
    await q.query(`ALTER TABLE "mock_tests" ALTER COLUMN "durationMinutes" SET DEFAULT '135'`);
    await q.query(`ALTER TYPE "public"."attempts_status_enum" RENAME TO "attempts_status_enum_old"`);
    await q.query(`CREATE TYPE "public"."attempts_status_enum" AS ENUM('PENDING', 'SCORING', 'SCORED', 'ERROR', 'UNSCORED')`);
    await q.query(`ALTER TABLE "attempts" ALTER COLUMN "status" DROP DEFAULT`);
    await q.query(`ALTER TABLE "attempts" ALTER COLUMN "status" TYPE "public"."attempts_status_enum" USING "status"::"text"::"public"."attempts_status_enum"`);
    await q.query(`ALTER TABLE "attempts" ALTER COLUMN "status" SET DEFAULT 'PENDING'`);
    await q.query(`DROP TYPE "public"."attempts_status_enum_old"`);
    await q.query(`ALTER TABLE "payments" ALTER COLUMN "durationDays" DROP NOT NULL`);
    await q.query(`CREATE UNIQUE INDEX "UQ_attempts_mock_item" ON "attempts" ("mockAttemptId", "questionId") WHERE "mockAttemptId" IS NOT NULL`);
    await q.query(`CREATE INDEX "IDX_attempts_question" ON "attempts" ("questionId")`);
    await q.query(`CREATE INDEX "IDX_attempts_user_created" ON "attempts" ("userId", "createdAt")`);
    await q.query(`ALTER TABLE "mock_test_attempts" ADD CONSTRAINT "FK_799f2e933dd22e0562fdd2f2232" FOREIGN KEY ("mockTestId") REFERENCES "mock_tests"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await q.query(`ALTER TABLE "attempts" ADD CONSTRAINT "FK_933820fe6e79d3719bed2cf80a7" FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await q.query(`ALTER TABLE "attempts" ADD CONSTRAINT "FK_71f9db06cfa6b6f75aa961e251b" FOREIGN KEY ("mockAttemptId") REFERENCES "mock_test_attempts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    await q.query(`ALTER TABLE "credit_ledger" ADD CONSTRAINT "FK_cc3aeb70069e46911458149e259" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await q.query(`ALTER TABLE "score_reviews" ADD CONSTRAINT "FK_4eed483f1c7ba837b25826227e0" FOREIGN KEY ("attemptId") REFERENCES "attempts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await this.backfillScores(q);
  }

  /**
   * Old marks used several scales. The maximum is filled in only where the row itself says what it was;
   * the rest stay null and are left out of averages.
   */
  private async backfillScores(q: QueryRunner): Promise<void> {
    await q.query(`
      UPDATE attempts a SET "maxScore" = m.max
      FROM (
        SELECT x.id, SUM((e.value)::text::float) AS max
        FROM attempts x, jsonb_each(x."scoreBreakdown") e
        WHERE jsonb_typeof(x."scoreBreakdown") = 'object' AND e.key LIKE '%\\_max' AND jsonb_typeof(e.value) = 'number'
        GROUP BY x.id
      ) m
      WHERE a.id = m.id AND a.status = 'SCORED' AND m.max > 0 AND a."totalScore" BETWEEN 0 AND m.max`);
    await q.query(`
      UPDATE attempts a SET "maxScore" = CASE WHEN t.type = 'SPEAKING_ANSWER_SHORT_QUESTION' THEN 1 ELSE 90 END
      FROM questions t
      WHERE a."questionId" = t.id AND a.status = 'SCORED' AND a."maxScore" IS NULL
        AND ((t.type = 'SPEAKING_ANSWER_SHORT_QUESTION' AND a."totalScore" BETWEEN 0 AND 1)
          OR (t.type::text ~ '^(READING|LISTENING)_' AND a."totalScore" BETWEEN 0 AND 90
              AND t.type NOT IN ('LISTENING_FIB_L', 'LISTENING_DICTATION', 'LISTENING_SUMMARIZE_SPOKEN_TEXT')))`);
    await q.query(`UPDATE attempts SET "scoreRatio" = "totalScore" / "maxScore" WHERE status = 'SCORED' AND "maxScore" > 0`);

    const rows: { userId: string; type: QuestionType; ratio: number }[] = await q.query(`
      SELECT a."userId", t.type, AVG(a."scoreRatio") AS ratio FROM attempts a JOIN questions t ON t.id = a."questionId"
      WHERE a."scoreRatio" IS NOT NULL GROUP BY 1, 2`);
    const byUser = new Map<string, { type: QuestionType; ratio: number }[]>();
    for (const r of rows) byUser.set(r.userId, [...(byUser.get(r.userId) ?? []), r]);
    await q.query(`UPDATE users SET "averageScore" = 0`);
    for (const [id, items] of byUser) {
      await q.query(`UPDATE users SET "averageScore" = $1 WHERE id = $2`, [estimate(items).overall ?? 0, id]);
    }
  }

  async down(): Promise<void> {
    throw new Error('This migration cannot be reverted. Restore a backup instead.');
  }
}
