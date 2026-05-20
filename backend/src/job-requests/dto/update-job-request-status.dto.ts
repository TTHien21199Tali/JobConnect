import { JobStatus } from '../entities/job-request.entity';

export class UpdateJobRequestStatusDto {
  status: JobStatus;
}