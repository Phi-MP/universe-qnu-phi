import nodemailer from 'nodemailer';

function createGmailTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass || user.includes('your_gmail')) {
    const err = new Error(
      'Máy chủ chưa cấu hình SMTP_USER / SMTP_PASS để gửi email OTP.'
    );
    err.statusCode = 500;
    throw err;
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
}

export async function sendOtpEmail({ to, fullName, otp }) {
  const transporter = createGmailTransporter();

  await transporter.sendMail({
    from: `"UniVerse QNU" <${process.env.SMTP_USER}>`,
    to,
    subject: '[UniVerse QNU] Mã xác thực OTP đặt lại mật khẩu',
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b;">
        <h2 style="color: #1e3a8a;">UniVerse QNU — Đặt lại mật khẩu</h2>
        <p>Xin chào <strong>${fullName}</strong>,</p>
        <p>Mã OTP xác thực của bạn là:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1e3a8a; padding: 12px 0;">
          ${otp}
        </div>
        <p>Mã có hiệu lực trong <strong>5 phút</strong>. Tuyệt đối không chia sẻ mã này cho bất kỳ ai.</p>
      </div>
    `,
  });
}
