import { Controller, Post, Body, UseGuards, Request, Get } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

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

  @Post('2fa/generate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  generateTwoFactor(@Request() req) {
    return this.authService.generateTwoFactorSecret(req.user.id, req.user.email);
  }

  @Post('2fa/verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  verifyTwoFactor(@Request() req, @Body('token') token: string) {
    return this.authService.verifyTwoFactor(req.user.id, token);
  }

  @Post('2fa/login')
  loginWithTwoFactor(@Body('userId') userId: string, @Body('token') token: string) {
    return this.authService.loginWithTwoFactor(userId, token);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@Request() req) {
    return this.usersService.findOneById(req.user.id);
  }

  @Post('forgot-password-otp')
  forgotPasswordOtp(
    @Body('email') email: string,
    @Body('role') role: string,
  ) {
    return this.authService.forgotPasswordOtp(email, role);
  }

  @Post('verify-otp')
  verifyOtp(
    @Body('email') email: string,
    @Body('otp') otp: string,
    @Body('role') role: string,
  ) {
    return this.authService.verifyOtp(email, otp, role);
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  changePassword(
    @Request() req,
    @Body('current_password') currentPassword: string,
    @Body('new_password') newPassword: string,
  ) {
    return this.authService.changePassword(req.user.id, currentPassword, newPassword);
  }
}