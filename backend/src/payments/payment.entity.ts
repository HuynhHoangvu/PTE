import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

export enum PaymentStatus {
  PENDING   = 'pending',
  VERIFIED  = 'verified',
  REJECTED  = 'rejected',
}

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user: User;

  @Column()
  userId: string;

  @Column()
  planName: string;

  /** Only on orders for the old day plans. */
  @Column({ type: 'int', nullable: true })
  durationDays: number;

  /** Copied from the pack when the order is made, so later price edits do not change it. */
  @Column({ type: 'int', nullable: true })
  credits: number;

  @Column({ type: 'uuid', nullable: true })
  packId: string;

  @Column()
  amountVnd: number;

  /** What the learner types in the bank transfer; identifies the order. */
  @Column()
  transferContent: string;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @Column({ nullable: true })
  adminNote: string;

  @Column({ nullable: true, type: 'timestamp' })
  verifiedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
