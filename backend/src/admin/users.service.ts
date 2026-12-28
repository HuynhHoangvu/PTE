import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { DataSource, Repository } from 'typeorm';
import { Attempt } from '../attempts/attempt.entity';
import { Actor, AuditService } from '../audit/audit.service';
import { CreditsService } from '../credits/credits.service';
import { MockTestAttempt } from '../mock-test/mock-test.entity';
import { User, UserRole } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { AdjustCreditsDto, CreateUserDto, UpdateUserDto, UserListQuery } from './admin.dto';

const PUBLIC_FIELDS = [
  'id', 'email', 'fullName', 'role', 'plan', 'premiumUntil', 'isActive', 'scoringCredits', 'totalAttempts', 'averageScore', 'streakDays',
  'loginCount', 'lastLoginAt', 'lastActiveAt', 'createdAt',
] as (keyof User)[];

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Attempt) private attempts: Repository<Attempt>,
    @InjectRepository(MockTestAttempt) private mocks: Repository<MockTestAttempt>,
    private db: DataSource,
    private stats: UsersService,
    private credits: CreditsService,
    private audit: AuditService,
  ) {}

  async list(q: UserListQuery) {
    const qb = this.users.createQueryBuilder('u').select(PUBLIC_FIELDS.map((f) => `u.${f}`))
      .orderBy(`u.${q.sort}`, 'DESC', 'NULLS LAST').addOrderBy('u.id').skip((q.page - 1) * q.limit).take(q.limit);
    if (q.search) qb.andWhere('(u.email ILIKE :s OR u.fullName ILIKE :s)', { s: `%${q.search}%` });
    if (q.role) qb.andWhere('u.role = :role', { role: q.role });
    if (q.plan) qb.andWhere('u.plan = :plan', { plan: q.plan });
    if (q.active !== undefined) qb.andWhere('u.isActive = :active', { active: q.active });
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: q.page, limit: q.limit };
  }

  private async find(id: string) {
    const user = await this.users.findOne({ where: { id }, select: PUBLIC_FIELDS });
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');
    return user;
  }

  async detail(id: string) {
    const [user, stats, ledger, mocks] = await Promise.all([
      this.find(id),
      this.stats.getStats(id),
      this.credits.history(id),
      this.mocks.find({
        where: { userId: id }, relations: ['mockTest'], order: { createdAt: 'DESC' }, take: 20,
        select: { id: true, status: true, totalScore: true, sectionScores: true, createdAt: true, completedAt: true, mockTest: { id: true, code: true, title: true } },
      }),
    ]);
    return { user, stats, ledger, mocks };
  }

  async create(dto: CreateUserDto, actor: Actor) {
    const taken = await this.users.createQueryBuilder('u').where('LOWER(u.email) = :email', { email: dto.email }).getExists();
    if (taken) throw new ConflictException('Email đã tồn tại');
    const saved = await this.users.save(this.users.create({ ...dto, password: await bcrypt.hash(dto.password, 10) }));
    await this.audit.log(actor, 'user.create', saved.email, { role: saved.role });
    return this.find(saved.id);
  }

  async update(id: string, dto: UpdateUserDto, actor: Actor) {
    const user = await this.find(id);
    const losesAdmin = user.role === UserRole.ADMIN && ((dto.role && dto.role !== UserRole.ADMIN) || dto.isActive === false);
    if (id === actor.userId && losesAdmin) throw new BadRequestException('Bạn không thể tự khóa hoặc tự bỏ quyền của mình');

    const { password, ...plain } = dto;
    const changes = Object.fromEntries(Object.entries(plain).filter(([k, v]) => v !== undefined && v !== user[k as keyof User]));
    const set = { ...changes, ...(password && { password: await bcrypt.hash(password, 10) }) };
    if (!Object.keys(set).length) return user;
    await this.users.update(id, set);
    await this.audit.log(actor, 'user.update', user.email, {
      before: Object.fromEntries(Object.keys(changes).map((k) => [k, user[k as keyof User]])), after: changes, ...(password && { passwordReset: true }),
    });
    return this.find(id);
  }

  async remove(id: string, actor: Actor) {
    if (id === actor.userId) throw new BadRequestException('Không thể tự xóa tài khoản đang đăng nhập');
    const user = await this.find(id);
    const attempts = await this.attempts.countBy({ userId: id });
    await this.users.delete(id);
    await this.audit.log(actor, 'user.delete', user.email, { attempts });
    return { success: true };
  }

  async adjustCredits(id: string, dto: AdjustCreditsDto, actor: Actor) {
    const user = await this.find(id);
    const applied = await this.db.transaction((tx) =>
      this.credits.add(id, dto.delta, 'admin', `admin:${dto.requestId}`, { note: dto.note, actorId: actor.userId }, tx));
    if (applied) await this.audit.log(actor, 'user.credits', user.email, { delta: dto.delta, note: dto.note });
    return this.find(id);
  }
}
