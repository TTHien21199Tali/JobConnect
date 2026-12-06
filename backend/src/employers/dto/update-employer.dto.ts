import { IsOptional, IsString, MaxLength, MinLength, IsMobilePhone } from 'class-validator';

export class UpdateEmployerDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  companyName?: string;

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