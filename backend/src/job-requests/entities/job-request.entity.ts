import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, ManyToOne, JoinColumn
} from 'typeorm';
import { Employer } from '../../employers/entities/employer.entity';
import { ExperienceLevel } from '../../reference/entities/experience-level.entity';
import { Province } from '../../reference/entities/province.entity';
import { District } from '../../reference/entities/district.entity';

export enum JobStatus {
  PENDING = 'pending',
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

  @Column({ nullable: true, default: 1 })
  quantity: number;

  @Column({ type: 'enum', enum: JobStatus, default: JobStatus.OPEN })
  status: JobStatus;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  requirements: string;

  @Column({ name: 'work_location', length: 300, nullable: true })
  workLocation: string;

  @Column({ name: 'experience_level_id', nullable: true })
  experienceLevelId: number;

  @ManyToOne(() => ExperienceLevel, { nullable: true })
  @JoinColumn({ name: 'experience_level_id' })
  experienceLevel: ExperienceLevel;

  @Column({ name: 'province_id', nullable: true })
  provinceId: number;

  @ManyToOne(() => Province, { nullable: true })
  @JoinColumn({ name: 'province_id' })
  province: Province;

  @Column({ name: 'district_id', nullable: true })
  districtId: number;

  @ManyToOne(() => District, { nullable: true })
  @JoinColumn({ name: 'district_id' })
  district: District;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}