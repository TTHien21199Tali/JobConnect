import { IsEmail, IsEnum, IsOptional, IsString, MinLength, Matches } from 'class-validator';

export class RegisterDto {
  @IsOptional()
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  email?: string;

  @IsOptional()
  @Matches(/^(\+84|84|0)(3[2-9]|5[6|8|9]|7[0|6-9]|8[0-9]|9[0-9])[0-9]{7}$/, {
    message: 'Số điện thoại không đúng định dạng (VD: 0901234567 hoặc +84901234567)'
  })
  phone?: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
  password: string;

  @IsEnum(['worker', 'employer'], { message: 'Role phải là worker hoặc employer' })
  role: 'worker' | 'employer';
}