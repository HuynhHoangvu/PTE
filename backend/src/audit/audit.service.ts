import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './audit-log.entity';

export interface Actor { userId: string; email: string; role: string }

@Injectable()
export class AuditService {
  constructor(@InjectRepository(AuditLog) private repo: Repository<AuditLog>) {}

  async log(actor: Actor, action: string, target: string, detail?: Record<string, any>) {
    await this.repo.insert({ actorId: actor.userId, actorEmail: actor.email, action, target, detail });
  }

  async list(query: { page: number; limit: number; search?: string }) {
    const qb = this.repo.createQueryBuilder('l').orderBy('l.createdAt', 'DESC').skip((query.page - 1) * query.limit).take(query.limit);
    if (query.search) qb.where('(l.actorEmail ILIKE :s OR l.action ILIKE :s OR l.target ILIKE :s)', { s: `%${query.search}%` });
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: query.page, limit: query.limit };
  }
}
