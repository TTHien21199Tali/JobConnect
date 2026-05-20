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
}