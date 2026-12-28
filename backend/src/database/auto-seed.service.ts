import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole } from '../users/user.entity';

/** Defaults from earlier versions of this public repository. */
const PUBLIC_PASSWORDS = ['Fly2026$$', 'Admin@123'];

@Injectable()
export class AutoSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AutoSeedService.name);

  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  /** Creates the first admin from ADMIN_EMAIL and ADMIN_PASSWORD. Never touches an existing account. */
  async onApplicationBootstrap() {
    if (process.env.NODE_ENV === 'production' && (await this.publicPasswordInUse())) {
      this.logger.error('An admin still uses a password that was published in the repository. Change it now.');
    }
    if (await this.userRepo.existsBy({ role: UserRole.ADMIN })) return;
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password || password.length < 10) {
      this.logger.warn('No admin account yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters), then restart.');
      return;
    }
    if (await this.userRepo.existsBy({ email })) {
      this.logger.warn('ADMIN_EMAIL belongs to an existing account, so no admin was created.');
      return;
    }
    await this.userRepo.insert({ email, fullName: 'Admin', password: await bcrypt.hash(password, 10), role: UserRole.ADMIN });
    this.logger.log('First admin account created');
  }

  private async publicPasswordInUse(): Promise<boolean> {
    const admins = await this.userRepo.find({ where: { role: UserRole.ADMIN }, select: ['id', 'password'] });
    for (const a of admins) for (const p of PUBLIC_PASSWORDS) if (a.password && (await bcrypt.compare(p, a.password))) return true;
    return false;
  }
}
