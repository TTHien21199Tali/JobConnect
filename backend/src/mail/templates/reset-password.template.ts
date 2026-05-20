export const resetPasswordTemplate = (resetLink: string) => `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #1F4E79;">Đặt lại mật khẩu</h2>
  <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
  <p>Bấm vào nút bên dưới để đặt lại mật khẩu:</p>
  <a href="${resetLink}" 
     style="background-color: #2E75B6; color: white; padding: 12px 24px; 
            text-decoration: none; border-radius: 4px; display: inline-block;">
    Đặt lại mật khẩu
  </a>
  <p style="color: #888; margin-top: 20px;">Link có hiệu lực trong <strong>15 phút</strong>.</p>
  <p style="color: #888;">Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>
</div>
`;