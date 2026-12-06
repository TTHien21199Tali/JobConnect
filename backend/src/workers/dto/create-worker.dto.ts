import { IsArray, IsDateString, IsEmail, IsIn, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CreateWorkerDto {
  @IsString()
  @MinLength(2, { message: 'Họ tên phải có ít nhất 2 ký tự' })
  @MaxLength(150)
  fullName: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  email?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Ngày sinh không đúng định dạng (YYYY-MM-DD)' })
  dateOfBirth?: string;

  @IsOptional()
  @IsIn(['Nam', 'Nữ', 'Khác'], { message: 'Giới tính không hợp lệ' })
  gender?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  desiredPositions?: string[];

  @IsOptional()
  @IsInt()
  experienceLevelId?: number;

  @IsOptional()
  @IsString()
  experienceDescription?: string;

  @IsOptional()
  @IsInt()
  desiredProvinceId?: number;

  @IsOptional()
  @IsInt()
  desiredDistrictId?: number;

  @IsOptional()
  @IsInt()
  desiredWorkZoneId?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  desiredRadius?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  desiredSalaryMin?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  desiredSalaryMax?: number;

  @IsOptional()
  @IsString()
  cvUrl?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;
}