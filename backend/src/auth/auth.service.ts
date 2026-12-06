import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserRole, User } from '../users/entities/user.entity';
import * as bcrypt from 'bcrypt';
import { MailService } from '../mail/mail.service';
import { v4 as uuidv4 } from 'uuid';
import * as QRCode from 'qrcode';
import { authenticator } from 'otplib';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private mailService: MailService,
  ) {}

  async generateTokens(userId: string, email: string, role: string) {
    const payload = { sub: userId, email, role };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: '1d',
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: '15m',
    });

    return { accessToken, refreshToken };
  }

  async register(dto: RegisterDto) {
    if (dto.role === 'employer' && !dto.email) {
      throw new BadRequestException('Doanh nghiệp phải đăng ký bằng email');
    }
    if (dto.role === 'worker' && !dto.phone) {
      throw new BadRequestException('Người lao động phải đăng ký bằng số điện thoại');
    }

    if (dto.email) {
      const existing = await this.usersService.findOneByEmail(dto.email);
      if (existing) {
        throw new ConflictException('Email đã được sử dụng');
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.usersService.create({
      email: dto.email,
      phone: dto.phone,
      passwordHash,
      role: dto.role as UserRole,
    });

    return { message: 'Đăng ký thành công', userId: user.id };
  }

  async login(dto: LoginDto) {
    const user = dto.email
      ? await this.usersService.findOneByEmail(dto.email)
      : await this.usersService.findOneByPhone(dto.phone!);

    if (!user) {
      throw new UnauthorizedException('Thông tin đăng nhập không đúng');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Thông tin đăng nhập không đúng');
    }

    if (user.role === UserRole.ADMIN && user.twoFactorEnabled) {
      return { requires_2fa: true, userId: user.id };
    }

    const { accessToken, refreshToken } = await this.generateTokens(
      user.id, user.email, user.role
    );

    await this.usersService.saveRefreshToken(user.id, refreshToken);

    return { access_token: accessToken, refresh_token: refreshToken };
  }

  async refreshToken(token: string) {
    try {
      const secret = this.configService.get<string>('JWT_REFRESH_SECRET');
      const payload = this.jwtService.verify(token, { secret });

      const user = await this.usersService.findOneById(payload.sub);

      if (!user || user.refreshToken !== token) {
        throw new UnauthorizedException('Refresh token không hợp lệ');
      }

      const { accessToken, refreshToken } = await this.generateTokens(
        user.id, user.email, user.role
      );

      await this.usersService.saveRefreshToken(user.id, refreshToken);

      return { access_token: accessToken, refresh_token: refreshToken };
    } catch (error) {
      throw new UnauthorizedException('Refresh token không hợp lệ hoặc đã hết hạn');
    }
  }

  async logout(userId: string) {
    await this.usersService.removeRefreshToken(userId);
    return { message: 'Đăng xuất thành công' };
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findOneByEmail(email);
    if (!user) {
      return { message: 'Nếu email tồn tại, link reset sẽ được gửi' };
    }

    const resetToken = uuidv4();
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    await this.usersService.saveResetToken(user.id, resetToken, expires);

    const resetLink = `http://localhost:3001/reset-password?token=${resetToken}`;
    await this.mailService.sendResetPasswordEmail(email, resetLink);

    return { message: 'Nếu email tồn tại, link reset sẽ được gửi' };
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.usersService.findOneByResetToken(token);

    if (!user || !user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
      throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.usersService.updatePassword(user.id, passwordHash);

    return { message: 'Đặt lại mật khẩu thành công' };
  }

  async generateTwoFactorSecret(userId: string, email: string) {
    const secret = authenticator.generateSecret();
    const otpAuthUrl = authenticator.keyuri(email, 'KetNoiViecLam', secret);
    const qrCode = await QRCode.toDataURL(otpAuthUrl);

    await this.usersService.saveTwoFactorSecret(userId, secret);

    return { qrCode, secret };
  }

  async verifyTwoFactor(userId: string, token: string) {
    const user = await this.usersService.findOneById(userId);
    if (!user || !user.twoFactorSecret) {
      throw new UnauthorizedException('2FA chưa được thiết lập');
    }

    authenticator.options = { window: 2 };
    const isValid = authenticator.verify({
      token,
      secret: user.twoFactorSecret,
    });

    if (!isValid) {
      throw new UnauthorizedException('Mã OTP không đúng');
    }

    await this.usersService.toggleTwoFactor(userId, true);
    return { message: '2FA đã được bật thành công' };
  }

  async loginWithTwoFactor(userId: string, token: string) {
    const user = await this.usersService.findOneById(userId);
    if (!user || !user.twoFactorSecret) {
      throw new UnauthorizedException('2FA chưa được thiết lập');
    }

    authenticator.options = { window: 2 };
    const isValid = authenticator.verify({
      token,
      secret: user.twoFactorSecret,
    });

    if (!isValid) {
      throw new UnauthorizedException('Mã OTP không đúng');
    }

    const { accessToken, refreshToken } = await this.generateTokens(
      user.id, user.email, user.role
    );

    await this.usersService.saveRefreshToken(user.id, refreshToken);

    return { access_token: accessToken, refresh_token: refreshToken };
  }

  async forgotPasswordOtp(email: string, role: string) {
    let user: User | null = null;

    if (role === 'employer') {
      user = await this.usersService.findOneByEmail(email);
    } else {
      user = await this.usersService.findOneByEmailInWorkers(email);
    }

    if (!user) {
      return { message: 'Nếu email tồn tại, mã OTP sẽ được gửi' };
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 10 * 60 * 1000);

    await this.usersService.saveResetOtp(user.id, otp, expires);
    await this.mailService.sendResetPasswordOtp(email, otp);

    return { message: 'Nếu email tồn tại, mã OTP sẽ được gửi' };
  }

  async verifyOtp(email: string, otp: string, role: string) {
    let user: User | null = null;

    if (role === 'employer') {
      user = await this.usersService.findOneByEmail(email);
    } else {
      user = await this.usersService.findOneByEmailInWorkers(email);
    }

    if (
      !user ||
      user.resetOtp !== otp ||
      !user.resetOtpExpires ||
      user.resetOtpExpires < new Date()
    ) {
      throw new UnauthorizedException('Mã OTP không đúng hoặc đã hết hạn');
    }

    const resetToken = uuidv4();
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    await this.usersService.saveResetToken(user.id, resetToken, expires);
    await this.usersService.clearResetOtp(user.id);

    return { resetToken };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.usersService.findOneById(userId);
    if (!user) throw new UnauthorizedException('Không tìm thấy tài khoản');

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) throw new UnauthorizedException('Mật khẩu hiện tại không đúng');

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.usersService.updatePassword(userId, passwordHash);

    return { message: 'Đổi mật khẩu thành công' };
  }
}