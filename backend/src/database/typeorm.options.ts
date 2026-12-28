import { DataSourceOptions } from 'typeorm';
import { User } from '../users/user.entity';
import { Question } from '../questions/question.entity';
import { Attempt } from '../attempts/attempt.entity';
import { MockTest, MockTestAttempt } from '../mock-test/mock-test.entity';
import { Payment } from '../payments/payment.entity';
import { CreditPack } from '../payments/credit-pack.entity';
import { CreditLedger } from '../credits/credit-ledger.entity';
import { ScoreReview } from '../admin/score-review.entity';
import { AuditLog } from '../audit/audit-log.entity';
import { Baseline1798400000000 } from './migrations/1798400000000-Baseline';
import { ScoringAndCredits1798400001000 } from './migrations/1798400001000-ScoringAndCredits';

// Timestamp columns carry no zone and the database writes UTC. Without this, times shift on a developer's machine.
process.env.TZ = 'UTC';

const isLocal = (host: string) => ['localhost', '127.0.0.1'].includes(host.toLowerCase());

/** Used by the app, the TypeORM command line and the seed script. The schema changes only through migrations. */
export function databaseOptions(env = process.env): DataSourceOptions {
  const url = env.DATABASE_URL?.trim();
  const managed = !!url && !url.includes('.internal') && !isLocal(new URL(url).hostname);
  return {
    type: 'postgres',
    ...(url
      ? { url }
      : {
          host: env.DB_HOST || 'localhost',
          port: Number(env.DB_PORT) || 5432,
          username: env.DB_USERNAME || 'postgres',
          password: env.DB_PASSWORD ?? 'password',
          database: env.DB_DATABASE || 'fly_edu',
        }),
    ssl: managed ? { rejectUnauthorized: false } : false,
    entities: [User, Question, Attempt, MockTest, MockTestAttempt, Payment, CreditPack, CreditLedger, ScoreReview, AuditLog],
    migrations: [Baseline1798400000000, ScoringAndCredits1798400001000],
    migrationsRun: true,
    synchronize: false,
    logging: false,
  };
}
