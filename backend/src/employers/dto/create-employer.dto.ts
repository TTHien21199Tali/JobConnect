import { IsOptional, IsString, MaxLength, MinLength, IsMobilePhone } from 'class-validator';

export class CreateEmployerDto {
  @IsString()
  @MinLength(2, { message: 'Tên công ty phải có ít nhất 2 ký tự' })
  @MaxLength(200, { message: 'Tên công ty không quá 200 ký tự' })
  companyName: string;

  @IsOptional()
  @IsMobilePhone('vi-VN', {}, { message: 'Số điện thoại không đúng định dạng' })
  contactPhone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  logoUrl?: string;
}