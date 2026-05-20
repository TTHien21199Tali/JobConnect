import { IsUUID } from 'class-validator';

export class CreateSubmissionDto {
  @IsUUID('4', { message: 'Worker ID không hợp lệ' })
  workerId: string;

  @IsUUID('4', { message: 'Job Request ID không hợp lệ' })
  jobRequestId: string;
}