import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../users/user.entity';

export type LedgerReason = 'score' | 'refund' | 'purchase' | 'admin';

/** Every change to users.scoringCredits. Rows are never edited. */
@Entity('credit_ledger')
@Index('IDX_credit_ledger_user', ['userId', 'createdAt'])
export class CreditLedger {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column('uuid')
  userId: string;

  @Column('int')
  delta: number;

  @Column('int')
  balance: number;

  @Column('varchar')
  reason: LedgerReason;

  /** One row per event: "score:<id>", "refund:score:<id>", "payment:<id>". */
  @Column({ unique: true })
  ref: string;

  @Column({ type: 'text', nullable: true })
  note: string;

  @Column({ type: 'uuid', nullable: true })
  actorId: string;

  @CreateDateColumn()
  createdAt: Date;
}
