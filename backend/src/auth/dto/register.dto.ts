import { IsEmail, IsEnum, IsOptional, IsString, MinLength, IsMobilePhone } from 'class-validator';

export class RegisterDto {
  @IsOptional()
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  email?: string;

  @IsOptional()
  @IsMobilePhone('vi-VN', {}, { message: 'Số điện thoại không đúng định dạng' })
  phone?: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
  password: string;

  @IsEnum(['worker', 'employer'], { message: 'Role phải là worker hoặc employer' })
  role: 'worker' | 'employer';
}