import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { resetPasswordTemplate } from './templates/reset-password.template';

@Injectable()
export class MailService {
  private resend: Resend;

  constructor(private configService: ConfigService) {
    this.resend = new Resend(configService.get<string>('RESEND_API_KEY'));
  }

  async sendResetPasswordEmail(to: string, resetLink: string): Promise<void> {
    await this.resend.emails.send({
      from: this.configService.get<string>('MAIL_FROM') as string,
      to,
      subject: 'Đặt lại mật khẩu - Kết Nối Việc Làm',
      html: resetPasswordTemplate(resetLink),
    });
  }

  async sendResetPasswordOtp(to: string, otp: string): Promise<void> {
    await this.resend.emails.send({
      from: this.configService.get<string>('MAIL_FROM') ?? 'onboarding@resend.dev',
      to,
      subject: 'Mã xác nhận đặt lại mật khẩu - Kết Nối Việc Làm',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1F4E79;">Mã xác nhận đặt lại mật khẩu</h2>
          <p>Bạn vừa yêu cầu đặt lại mật khẩu. Nhập mã OTP bên dưới:</p>
          <div style="text-align: center; margin: 30px 0;">
            <span style="font-size: 40px; font-weight: bold; letter-spacing: 12px;
                        color: #2E75B6; background: #EFF6FF; padding: 16px 28px; border-radius: 12px;">
              ${otp}
            </span>
          </div>
          <p style="color: #888;">Mã có hiệu lực trong <strong>10 phút</strong>.</p>
          <p style="color: #888;">Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
        </div>
      `,
    });
  }
}