import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Actor, AuditService } from '../audit/audit.service';
import { CreditLedger } from '../credits/credit-ledger.entity';
import { CreditPack } from '../payments/credit-pack.entity';
import { Payment } from '../payments/payment.entity';
import { PaymentsService } from '../payments/payments.service';
import { PackDto, PageQuery, PaymentListQuery } from './admin.dto';

@Injectable()
export class AdminBillingService {
  constructor(
    @InjectRepository(CreditPack) private packs: Repository<CreditPack>,
    @InjectRepository(Payment) private payments: Repository<Payment>,
    @InjectRepository(CreditLedger) private ledger: Repository<CreditLedger>,
    private orders: PaymentsService,
    private audit: AuditService,
  ) {}

  async listPacks() {
    return { bankReady: !!(await this.orders.shop()).bank, packs: await this.packs.find({ order: { sortOrder: 'ASC', amountVnd: 'ASC' } }) };
  }

  async savePack(dto: PackDto, actor: Actor, id?: string) {
    if (id && !(await this.packs.existsBy({ id }))) throw new NotFoundException('Không tìm thấy gói');
    const saved = await this.packs.save(this.packs.create({ ...(id && { id }), ...dto }));
    await this.audit.log(actor, id ? 'pack.update' : 'pack.create', dto.name, { ...dto });
    return saved;
  }

  async listPayments(q: PaymentListQuery) {
    const qb = this.payments.createQueryBuilder('p').innerJoin('p.user', 'u').select(['p', 'u.id', 'u.fullName', 'u.email'])
      .orderBy('p.createdAt', q.status === 'pending' ? 'ASC' : 'DESC').skip((q.page - 1) * q.limit).take(q.limit);
    if (q.status) qb.andWhere('p.status = :status', { status: q.status });
    if (q.search) qb.andWhere('(p.transferContent ILIKE :s OR u.email ILIKE :s OR u.fullName ILIKE :s)', { s: `%${q.search}%` });
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: q.page, limit: q.limit };
  }

  async verify(id: string, actor: Actor) {
    const p = await this.orders.verify(id, actor.userId);
    await this.audit.log(actor, 'payment.verify', p.transferContent, { amountVnd: p.amountVnd, credits: p.credits, userId: p.userId });
    return p;
  }

  async reject(id: string, note: string | undefined, actor: Actor) {
    const p = await this.orders.reject(id, note);
    await this.audit.log(actor, 'payment.reject', p.transferContent, { note });
    return p;
  }

  async listLedger(q: PageQuery) {
    const qb = this.ledger.createQueryBuilder('l').innerJoin('l.user', 'u').select(['l', 'u.id', 'u.fullName', 'u.email'])
      .orderBy('l.createdAt', 'DESC').skip((q.page - 1) * q.limit).take(q.limit);
    if (q.search) qb.andWhere('(u.email ILIKE :s OR u.fullName ILIKE :s OR l.note ILIKE :s)', { s: `%${q.search}%` });
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: q.page, limit: q.limit };
  }
}
