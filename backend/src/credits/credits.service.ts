import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { User, UserPlan, UserRole } from '../users/user.entity';
import { CreditLedger, LedgerReason } from './credit-ledger.entity';

export class NoCreditsException extends HttpException {
  constructor() {
    super({ code: 'NO_SCORING_CREDITS', message: 'Bạn đã dùng hết lượt chấm AI.' }, HttpStatus.PAYMENT_REQUIRED);
  }
}

type Holder = Pick<User, 'role' | 'plan' | 'premiumUntil'>;

/** Staff and learners with a running Premium plan are not charged. */
export const hasUnlimitedScoring = (u: Holder): boolean =>
  u.role === UserRole.ADMIN || u.role === UserRole.TEACHER || (u.plan === UserPlan.PREMIUM && (!u.premiumUntil || u.premiumUntil > new Date()));

/** The only code that changes users.scoringCredits. Every method runs in a transaction. */
@Injectable()
export class CreditsService {
  constructor(private db: DataSource) {}

  async status(userId: string) {
    const user = await this.db.getRepository(User).findOneOrFail({
      where: { id: userId }, select: ['id', 'role', 'plan', 'premiumUntil', 'scoringCredits'],
    });
    return { credits: user.scoringCredits, unlimited: hasUnlimitedScoring(user) };
  }

  /** Takes one credit. Returns the ledger reference to refund, or null when the user is not charged. */
  async charge(userId: string, id: string, tx: EntityManager): Promise<string | null> {
    const user = await tx.findOneOrFail(User, { where: { id: userId }, select: ['id', 'role', 'plan', 'premiumUntil'] });
    if (hasUnlimitedScoring(user)) return null;
    // One statement, so parallel requests cannot take the balance below zero.
    const [[row]] = await tx.query(
      `UPDATE users SET "scoringCredits" = "scoringCredits" - 1 WHERE id = $1 AND "scoringCredits" > 0 RETURNING "scoringCredits"`,
      [userId],
    );
    if (!row) throw new NoCreditsException();
    const ref = `score:${id}`;
    await tx.insert(CreditLedger, { userId, delta: -1, balance: row.scoringCredits, reason: 'score', ref });
    return ref;
  }

  /** Gives a charge back once, however many times it is called. */
  async refund(userId: string, chargeRef: string | null, note: string, tx: EntityManager): Promise<void> {
    if (chargeRef) await this.add(userId, 1, 'refund', `refund:${chargeRef}`, { note }, tx);
  }

  /** Adds or removes credits. Returns false when this `ref` was already applied. */
  async add(
    userId: string, delta: number, reason: LedgerReason, ref: string, extra: { note?: string; actorId?: string }, tx: EntityManager,
  ): Promise<boolean> {
    const inserted = await tx
      .createQueryBuilder().insert().into(CreditLedger)
      .values({ userId, delta, balance: 0, reason, ref, ...extra }).orIgnore().returning('id').execute();
    const id = inserted.raw[0]?.id;
    if (!id) return false;
    const [[row]] = await tx.query(
      `UPDATE users SET "scoringCredits" = "scoringCredits" + $2 WHERE id = $1 AND "scoringCredits" + $2 >= 0 RETURNING "scoringCredits"`, [userId, delta],
    );
    if (!row) throw new BadRequestException('Số lượt không được xuống dưới 0');
    await tx.update(CreditLedger, id, { balance: row.scoringCredits });
    return true;
  }

  history(userId: string) {
    return this.db.getRepository(CreditLedger).find({ where: { userId }, order: { createdAt: 'DESC' }, take: 50 });
  }
}
