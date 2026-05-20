import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('refresh')
  refresh(@Body('refresh_token') token: string) {
    return this.authService.refreshToken(token);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  logout(@Request() req) {
    return this.authService.logout(req.user.id);
  }

  @Post('forgot-password')
  forgotPassword(@Body('email') email: string) {
    return this.authService.forgotPassword(email);
  }

  @Post('reset-password')
  resetPassword(
    @Body('token') token: string,
    @Body('new_password') newPassword: string,
  ) {
    return this.authService.resetPassword(token, newPassword);
  }

  // 2FA — Chỉ Admin mới dùng được
  @Post('2fa/generate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  generateTwoFactor(@Request() req) {
    return this.authService.generateTwoFactorSecret(req.user.id, req.user.email);
  }

  @Post('2fa/verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  verifyTwoFactor(
    @Request() req,
    @Body('token') token: string,
  ) {
    return this.authService.verifyTwoFactor(req.user.id, token);
  }

  @Post('2fa/login')
  loginWithTwoFactor(
    @Body('userId') userId: string,
    @Body('token') token: string,
  ) {
    return this.authService.loginWithTwoFactor(userId, token);
  }
}