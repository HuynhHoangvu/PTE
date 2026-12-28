import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Attempt } from '../attempts/attempt.entity';

/** A person changed or re-ran a mark. `before` keeps what the learner had, including the AI original. */
@Entity('score_reviews')
@Index('IDX_score_reviews_attempt', ['attemptId'])
export class ScoreReview {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Attempt, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'attemptId' })
  attempt: Attempt;

  @Column('uuid')
  attemptId: string;

  @Column('uuid')
  reviewerId: string;

  @Column()
  reviewerName: string;

  @Column('text')
  reason: string;

  @Column({ type: 'jsonb', nullable: true })
  before: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  after: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;
}
