import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, ManyToOne, JoinColumn
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ name: 'is_read', default: false })
  isRead: boolean;

  // --- 3 field mới ---
  @Column({ nullable: true, default: null })
  type: string;

  @Column({ name: 'job_request_id', nullable: true, default: null })
  jobRequestId: string;

  @Column({ name: 'submission_id', nullable: true, default: null })
  submissionId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}