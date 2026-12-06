import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  findAll(): Promise<User[]> {
    return this.usersRepository.find();
  }

  findOneById(id: string): Promise<User | null> {
    return this.usersRepository.findOneBy({ id });
  }

  findOneByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOneBy({ email });
  }

  async create(data: Partial<User>): Promise<User> {
    const user = this.usersRepository.create(data);
    return this.usersRepository.save(user);
  }

  findOneByPhone(phone: string): Promise<User | null> {
  return this.usersRepository.findOneBy({ phone });
  }

  // Lưu refresh token vào DB
  async saveRefreshToken(id: string, refreshToken: string): Promise<void> {
    await this.usersRepository.update(id, { refreshToken });
  }

  // Xóa refresh token khi logout
  async removeRefreshToken(id: string): Promise<void> {
    await this.usersRepository.update(id, { refreshToken: null });
  }

  // Lưu reset password token vào DB
  async saveResetToken(id: string, token: string, expires: Date): Promise<void> {
    await this.usersRepository.update(id, {
      resetPasswordToken: token,
      resetPasswordExpires: expires,
    });
  }

  // Tìm user theo reset token
  findOneByResetToken(token: string): Promise<User | null> {
    return this.usersRepository.findOneBy({ resetPasswordToken: token });
  }

  // Cập nhật mật khẩu mới và xóa reset token
  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await this.usersRepository.update(id, {
      passwordHash,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });
  }

  // Lưu 2FA secret vào DB
  async saveTwoFactorSecret(id: string, secret: string): Promise<void> {
    await this.usersRepository.update(id, { twoFactorSecret: secret });
  }

  // Bật/tắt 2FA
  async toggleTwoFactor(id: string, enabled: boolean): Promise<void> {
    await this.usersRepository.update(id, { twoFactorEnabled: enabled });
  }

  // Lưu OTP vào DB
  async saveResetOtp(id: string, otp: string | null, expires: Date | null): Promise<void> {
    await this.usersRepository.update(id, {
      resetOtp: otp,
      resetOtpExpires: expires,
    });
  }

  // Tìm user theo email trong bảng workers (worker dùng email hồ sơ)
  async findOneByEmailInWorkers(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .innerJoin('workers', 'w', 'w.user_id = user.id')
      .where('w.email = :email', { email })
      .getOne();
  }

  // Cập nhật OTP đã dùng → xóa đi
  async clearResetOtp(id: string): Promise<void> {
    await this.usersRepository.update(id, {
      resetOtp: null,
      resetOtpExpires: null,
    });
  }

} 