import { IsEnum } from 'class-validator';
import { WorkerStatus } from '../entities/worker.entity';

export class UpdateWorkerStatusDto {
  @IsEnum(WorkerStatus, { message: 'Trạng thái phải là pending, approved hoặc rejected' })
  status: WorkerStatus;
}