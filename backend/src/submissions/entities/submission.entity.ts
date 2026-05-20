import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, ManyToOne, JoinColumn
} from 'typeorm';
import { Worker } from '../../workers/entities/worker.entity';
import { JobRequest } from '../../job-requests/entities/job-request.entity';

export enum SubmissionStatus {
  SENT = 'sent',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
}

@Entity('submissions')
export class Submission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'worker_id' })
  workerId: string;

  @ManyToOne(() => Worker)
  @JoinColumn({ name: 'worker_id' })
  worker: Worker;

  @Column({ name: 'job_request_id' })
  jobRequestId: string;

  @ManyToOne(() => JobRequest)
  @JoinColumn({ name: 'job_request_id' })
  jobRequest: JobRequest;

  @Column({ type: 'enum', enum: SubmissionStatus, default: SubmissionStatus.SENT })
  status: SubmissionStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}