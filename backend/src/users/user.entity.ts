import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, OneToMany,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { Attempt } from '../attempts/attempt.entity';
import { MockTestAttempt } from '../mock-test/mock-test.entity';

export enum UserPlan {
  FREE = 'free',
  PREMIUM = 'premium',
}

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
  TEACHER = 'teacher',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  fullName: string;

  /** Google subject (sub); đăng nhập Google */
  @Column({ nullable: true, unique: true })
  googleId: string;

  @Column({ nullable: true })
  @Exclude()
  password: string;

  @Column({ type: 'enum', enum: UserPlan, default: UserPlan.FREE })
  plan: UserPlan;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.USER })
  role: UserRole;

  @Column({ default: true })
  isActive: boolean;

  @Column({ nullable: true })
  avatarUrl: string;

  @Column({ default: 0 })
  streakDays: number;

  @Column({ nullable: true, type: 'timestamp' })
  lastActiveAt: Date;

  /** Số lần đăng nhập thành công (email/Google). */
  @Column({ default: 0 })
  loginCount: number;

  @Column({ nullable: true, type: 'timestamp' })
  lastLoginAt: Date;

  @Column({ nullable: true, type: 'timestamp' })
  premiumUntil: Date;

  /** AI scorings left. `update: false` keeps user.save() from writing back an old balance; CreditsService uses SQL. */
  @Column({ default: 10, update: false })
  scoringCredits: number;

  @Column({ default: 0 })
  totalAttempts: number;

  @Column({ type: 'float', default: 0 })
  averageScore: number;

  @OneToMany(() => Attempt, (a) => a.user)
  attempts: Attempt[];

  @OneToMany(() => MockTestAttempt, (m) => m.user)
  mockTestAttempts: MockTestAttempt[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
