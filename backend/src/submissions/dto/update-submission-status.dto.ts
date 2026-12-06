import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { SubmissionStatus } from '../entities/submission.entity';

export class UpdateSubmissionStatusDto {
  @IsEnum(SubmissionStatus)
  status: SubmissionStatus;

  @IsOptional()
  @IsString()
  rejectionReason?: string;

  @IsOptional()
  @IsDateString()
  interviewDate?: string;

  @IsOptional()
  @IsString()
  interviewLocation?: string;

  @IsOptional()
  @IsString()
  interviewNote?: string;

  @IsOptional()
  @IsString()
  endedReason?: string;
}