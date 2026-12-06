import { IsEnum } from 'class-validator';
import { JobStatus } from '../entities/job-request.entity';

export class UpdateJobRequestStatusDto {
  @IsEnum(JobStatus)
  status: JobStatus;
}