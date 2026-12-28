import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { CreditsService } from '../credits/credits.service';
import { User, UserPlan } from '../users/user.entity';
import { CreditPack } from './credit-pack.entity';
import { Payment, PaymentStatus } from './payment.entity';

/** No 0/O or 1/I/L: learners type this code by hand. */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const transferCode = () => `PTE ${Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')}`;
const MAX_OPEN_ORDERS = 3;

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private payments: Repository<Payment>,
    @InjectRepository(CreditPack) private packs: Repository<CreditPack>,
    private db: DataSource,
    private credits: CreditsService,
  ) {}

  /** Bank details come from the environment. Without them nothing is on sale. */
  private bank() {
    const { BANK_NAME: name, BANK_ACCOUNT: account, BANK_HOLDER: holder } = process.env;
    return name && account && holder ? { name, account, holder } : null;
  }

  async shop() {
    const bank = this.bank();
    return { bank, packs: bank ? await this.packs.find({ where: { isActive: true }, order: { sortOrder: 'ASC', amountVnd: 'ASC' } }) : [] };
  }

  async order(userId: string, packId: string) {
    const pack = this.bank() && (await this.packs.findOneBy({ id: packId, isActive: true }));
    if (!pack) throw new NotFoundException('Gói này không còn bán');
    const open = await this.payments.findBy({ userId, status: PaymentStatus.PENDING });
    const same = open.find((p) => p.packId === pack.id && p.amountVnd === pack.amountVnd && p.credits === pack.credits);
    if (same) return same;
    if (open.length >= MAX_OPEN_ORDERS) throw new BadRequestException('Bạn đang có nhiều đơn chờ duyệt. Hãy hủy bớt trước khi tạo đơn mới.');
    return this.payments.save(this.payments.create({
      userId, packId: pack.id, planName: pack.name, credits: pack.credits, amountVnd: pack.amountVnd, transferContent: transferCode(),
    }));
  }

  mine(userId: string) {
    return this.payments.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 50 });
  }

  async cancel(id: string, userId: string) {
    const done = await this.payments.update({ id, userId, status: PaymentStatus.PENDING }, { status: PaymentStatus.REJECTED, adminNote: 'Người mua hủy đơn' });
    if (!done.affected) throw new ConflictException('Đơn này đã được xử lý');
    return { success: true };
  }

  /** Approving twice, or from two tabs, adds the credits once: only the first update finds the order pending. */
  async verify(id: string, actorId: string): Promise<Payment> {
    return this.db.transaction(async (tx) => {
      const done = await tx.update(Payment, { id, status: PaymentStatus.PENDING }, { status: PaymentStatus.VERIFIED, verifiedAt: new Date() });
      const payment = await tx.findOneBy(Payment, { id });
      if (!payment) throw new NotFoundException('Không tìm thấy đơn');
      if (!done.affected) throw new ConflictException('Đơn này đã được xử lý');

      if (payment.credits) {
        await this.credits.add(payment.userId, payment.credits, 'purchase', `payment:${id}`, { note: payment.planName, actorId }, tx);
      } else if (payment.durationDays) {
        // Orders for the old day plans that were still waiting. A running plan is extended.
        const user = await tx.findOneByOrFail(User, { id: payment.userId });
        const from = user.premiumUntil > new Date() ? user.premiumUntil : new Date();
        await tx.update(User, user.id, { plan: UserPlan.PREMIUM, premiumUntil: new Date(from.getTime() + payment.durationDays * 86_400_000) });
      }
      return payment;
    });
  }

  async reject(id: string, note?: string): Promise<Payment> {
    const done = await this.payments.update({ id, status: PaymentStatus.PENDING }, { status: PaymentStatus.REJECTED, adminNote: note });
    const payment = await this.payments.findOneBy({ id });
    if (!payment) throw new NotFoundException('Không tìm thấy đơn');
    if (!done.affected) throw new ConflictException('Đơn này đã được xử lý');
    return payment;
  }
}
