import { IsArray, IsOptional, IsString, MaxLength, MinLength, IsMobilePhone } from 'class-validator';

export class UpdateWorkerDto {
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Họ tên phải có ít nhất 2 ký tự' })
  @MaxLength(150, { message: 'Họ tên không quá 150 ký tự' })
  fullName?: string;

  @IsOptional()
  @IsMobilePhone('vi-VN', {}, { message: 'Số điện thoại không đúng định dạng' })
  phone?: string;

  @IsOptional()
  @IsArray({ message: 'Kỹ năng phải là mảng' })
  @IsString({ each: true, message: 'Mỗi kỹ năng phải là chuỗi' })
  skills?: string[];
}