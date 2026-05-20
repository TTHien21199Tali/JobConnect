import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CreateJobRequestDto {
  @IsString()
  @MinLength(5, { message: 'Tiêu đề phải có ít nhất 5 ký tự' })
  @MaxLength(200, { message: 'Tiêu đề không quá 200 ký tự' })
  jobTitle: string;

  @IsOptional()
  @IsInt({ message: 'Lương tối thiểu phải là số nguyên' })
  @Min(0, { message: 'Lương tối thiểu không được âm' })
  salaryMin?: number;

  @IsOptional()
  @IsInt({ message: 'Lương tối đa phải là số nguyên' })
  @Min(0, { message: 'Lương tối đa không được âm' })
  salaryMax?: number;
}