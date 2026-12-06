import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { ExperienceLevel } from '../../reference/entities/experience-level.entity';
import { Province } from '../../reference/entities/province.entity';
import { District } from '../../reference/entities/district.entity';
import { WorkZone } from '../../reference/entities/work-zone.entity';

export enum WorkerStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  WORKING = 'working',
}

@Entity('workers')
export class Worker {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'full_name', length: 150 })
  fullName: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  email: string;

  @Column({ name: 'date_of_birth', type: 'date', nullable: true })
  dateOfBirth: string;

  @Column({ length: 10, nullable: true })
  gender: string;

  @Column({ length: 255, nullable: true })
  address: string;

  @Column({ type: 'text', array: true, nullable: true })
  desired_positions: string[];

  @Column({ name: 'experience_level_id', nullable: true })
  experienceLevelId: number;

  @ManyToOne(() => ExperienceLevel, { nullable: true })
  @JoinColumn({ name: 'experience_level_id' })
  experienceLevel: ExperienceLevel;

  @Column({ name: 'experience_description', type: 'text', nullable: true })
  experienceDescription: string;

  @Column({ name: 'desired_province_id', nullable: true })
  desiredProvinceId: number;

  @ManyToOne(() => Province, { nullable: true })
  @JoinColumn({ name: 'desired_province_id' })
  desiredProvince: Province;

  @Column({ name: 'desired_district_id', nullable: true })
  desiredDistrictId: number;

  @ManyToOne(() => District, { nullable: true })
  @JoinColumn({ name: 'desired_district_id' })
  desiredDistrict: District;

  @Column({ name: 'desired_work_zone_id', nullable: true })
  desiredWorkZoneId: number;

  @ManyToOne(() => WorkZone, { nullable: true })
  @JoinColumn({ name: 'desired_work_zone_id' })
  desiredWorkZone: WorkZone;

  @Column({ name: 'desired_radius', nullable: true })
  desiredRadius: number;

  @Column({ name: 'desired_salary_min', nullable: true })
  desiredSalaryMin: number;

  @Column({ name: 'desired_salary_max', nullable: true })
  desiredSalaryMax: number;

  @Column({ name: 'cv_url', nullable: true })
  cvUrl: string;

  @Column({ name: 'avatar_url', nullable: true })
  avatarUrl: string;

  @Column({ type: 'enum', enum: WorkerStatus, default: WorkerStatus.PENDING })
  status: WorkerStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}