import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, ManyToOne, JoinColumn
} from 'typeorm';
import { Worker } from '../../workers/entities/worker.entity';
import { JobRequest } from '../../job-requests/entities/job-request.entity';

export enum SubmissionStatus {
  SENT = 'sent',
  REVIEWING = 'reviewing',
  INTERVIEWING = 'interviewing',
  HIRED = 'hired',
  REJECTED = 'rejected',
  ENDED = 'ended',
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

  @Column({ name: 'rejection_reason', type: 'text', nullable: true, default: null })
  rejectionReason: string;

  @Column({ name: 'interview_date', type: 'timestamp', nullable: true, default: null })
  interviewDate: Date;

  @Column({ name: 'interview_location', type: 'varchar', length: 300, nullable: true, default: null })
  interviewLocation: string;

  @Column({ name: 'interview_note', type: 'text', nullable: true, default: null })
  interviewNote: string;

  @Column({ name: 'hired_at', type: 'timestamp', nullable: true, default: null })
  hiredAt: Date;

  @Column({ name: 'ended_at', type: 'timestamp', nullable: true, default: null })
  endedAt: Date;

  @Column({ name: 'ended_reason', type: 'text', nullable: true, default: null })
  endedReason: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}