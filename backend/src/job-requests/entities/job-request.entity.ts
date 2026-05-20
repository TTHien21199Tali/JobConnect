import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, ManyToOne, JoinColumn
} from 'typeorm';
import { Employer } from '../../employers/entities/employer.entity';

export enum JobStatus {
  OPEN = 'open',
  CLOSED = 'closed',
}

@Entity('job_requests')
export class JobRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'employer_id' })
  employerId: string;

  @ManyToOne(() => Employer)
  @JoinColumn({ name: 'employer_id' })
  employer: Employer;

  @Column({ name: 'job_title', length: 200, nullable: true })
  jobTitle: string;

  @Column({ name: 'salary_min', nullable: true })
  salaryMin: number;

  @Column({ name: 'salary_max', nullable: true })
  salaryMax: number;

  @Column({ type: 'enum', enum: JobStatus, default: JobStatus.OPEN })
  status: JobStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}