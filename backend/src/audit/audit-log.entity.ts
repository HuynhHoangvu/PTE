import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** No foreign keys: the record must outlive the account or item it is about. */
@Entity('audit_logs')
@Index('IDX_audit_logs_created', ['createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  actorId: string;

  @Column()
  actorEmail: string;

  @Column()
  action: string;

  @Column()
  target: string;

  @Column({ type: 'jsonb', nullable: true })
  detail: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;
}
