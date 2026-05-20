import { IsEnum } from 'class-validator';
import { EmployerStatus } from '../entities/employer.entity';

export class UpdateEmployerStatusDto {
  @IsEnum(EmployerStatus, { message: 'Trạng thái phải là pending, approved hoặc rejected' })
  status: EmployerStatus;
}