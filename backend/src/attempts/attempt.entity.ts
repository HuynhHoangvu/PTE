import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Question } from '../questions/question.entity';
import { MockTestAttempt } from '../mock-test/mock-test.entity';

export enum AttemptStatus {
  PENDING = 'PENDING',
  SCORING = 'SCORING',
  SCORED = 'SCORED',
  ERROR = 'ERROR',
  /** Saved during a mock test, waiting for a scoring credit. */
  UNSCORED = 'UNSCORED',
}

@Entity('attempts')
@Index('IDX_attempts_user_created', ['userId', 'createdAt'])
@Index('IDX_attempts_question', ['questionId'])
@Index('UQ_attempts_mock_item', ['mockAttemptId', 'questionId'], { unique: true, where: '"mockAttemptId" IS NOT NULL' })
export class Attempt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (u) => u.attempts, { onDelete: 'CASCADE' })
  @JoinColumn()
  user: User;

  @Column()
  userId: string;

  @ManyToOne(() => Question, (q) => q.attempts, { onDelete: 'RESTRICT' })
  @JoinColumn()
  question: Question;

  @Column()
  questionId: string;

  // For speaking: audio file URL (uploaded)
  @Column({ nullable: true })
  audioUrl: string;

  // For speaking: audio file binary data (stored in DB)
  @Column({ type: 'bytea', nullable: true })
  audioData: Buffer;

  // For writing: text answer
  @Column({ type: 'text', nullable: true })
  textAnswer: string;

  // For MC/FIB: selected answers as JSON
  @Column({ type: 'jsonb', nullable: true })
  selectedAnswers: any;

  // AI Scoring results
  @Column({ type: 'float', nullable: true })
  totalScore: number;

  /** Points the question is worth. Null on old attempts whose scale is unknown. */
  @Column({ type: 'float', nullable: true })
  maxScore: number;

  /** totalScore / maxScore. Null means "do not count this in averages". */
  @Column({ type: 'float', nullable: true })
  scoreRatio: number;

  /** Trait marks with their maxima: { content: 4, content_max: 6, ... } */
  @Column({ type: 'jsonb', nullable: true })
  scoreBreakdown: Record<string, any>;

  @Column({ nullable: true })
  rubricVersion: string;

  /** code | ai | offline | human */
  @Column({ nullable: true })
  scoredBy: string;

  /** What the marks are based on: quotes, missed words, phone scores. */
  @Column({ type: 'jsonb', nullable: true })
  evidence: Record<string, any>;

  @ManyToOne(() => MockTestAttempt, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'mockAttemptId' })
  mockAttempt: MockTestAttempt;

  @Column({ type: 'uuid', nullable: true })
  mockAttemptId: string;

  /** Ledger entry that paid for the current scoring run. */
  @Column({ type: 'varchar', nullable: true })
  chargeRef: string;

  @Column({ type: 'timestamp', nullable: true })
  scoringStartedAt: Date;

  // AI feedback text
  @Column({ type: 'text', nullable: true })
  feedback: string;

  // AI Tutor enriched data
  @Column({ type: 'text', nullable: true })
  tutorTip: string;

  @Column({ type: 'jsonb', nullable: true })
  wordErrors: { word: string; issue: string; tip: string }[];

  @Column({ type: 'jsonb', nullable: true })
  vocabSuggestions: { original: string; better: string; reason: string }[];

  // Transcription from Whisper (speaking tasks)
  @Column({ type: 'text', nullable: true })
  transcription: string;

  @Column({ type: 'enum', enum: AttemptStatus, default: AttemptStatus.PENDING })
  status: AttemptStatus;

  // Duration in seconds
  @Column({ nullable: true })
  duration: number;

  @CreateDateColumn()
  createdAt: Date;
}
