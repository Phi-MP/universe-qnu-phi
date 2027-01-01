import { Router } from 'express';
import {
  registerStudent,
  loginWithPassword,
  loginWithGoogle,
  requestPasswordOtp,
  verifyPasswordOtp,
  resetPasswordWithOtp,
} from '../services/authService.js';

const router = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', async (req, res, next) => {
  try {
    const { username, password, email, fullName, major } = req.body || {};

    if (
      typeof username !== 'string' ||
      !username.trim() ||
      typeof password !== 'string' ||
      !password ||
      typeof email !== 'string' ||
      !email.trim() ||
      typeof fullName !== 'string' ||
      !fullName.trim() ||
      typeof major !== 'string' ||
      !major.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Vui lòng nhập đầy đủ: tên đăng nhập, mật khẩu, email, họ tên và ngành học.',
      });
    }

    if (username.trim().length < 3 || /\s/.test(username.trim())) {
      return res.status(400).json({
        success: false,
        message:
          'Tên đăng nhập phải có ít nhất 3 ký tự và không chứa khoảng trắng.',
      });
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Địa chỉ email không đúng định dạng.',
      });
    }

    const { user, ledgerEntry } = await registerStudent({
      username,
      password,
      email,
      fullName,
      major,
    });

    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công! Bạn được tặng 250 xu UC.',
      data: {
        user,
        initialLedgerHash: ledgerEntry.hash,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};

    if (
      typeof username !== 'string' ||
      !username.trim() ||
      typeof password !== 'string' ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên đăng nhập và mật khẩu.',
      });
    }

    const data = await loginWithPassword({ username, password });
    return res.status(200).json({
      success: true,
      message: 'Đăng nhập thành công!',
      data,
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/google-login', async (req, res, next) => {
  try {
    const { credential } = req.body || {};

    if (typeof credential !== 'string' || !credential.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu mã xác thực Google (credential).',
      });
    }

    const data = await loginWithGoogle({ credential });
    return res.status(200).json({
      success: true,
      message: 'Đăng nhập Google thành công!',
      data,
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập địa chỉ email hợp lệ.',
      });
    }

    const data = await requestPasswordOtp(email);
    return res.status(200).json({
      success: true,
      message: 'Mã OTP đã được gửi tới email của bạn (hiệu lực 5 phút).',
      data,
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/verify-otp', async (req, res, next) => {
  try {
    const { email, otp } = req.body || {};
    if (
      typeof email !== 'string' ||
      !EMAIL_REGEX.test(email.trim()) ||
      typeof otp !== 'string' ||
      !otp.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ email và mã OTP.',
      });
    }

    const data = await verifyPasswordOtp({ email, otp });
    return res.status(200).json({
      success: true,
      message: 'Xác minh OTP thành công! Vui lòng đặt mật khẩu mới.',
      data,
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body || {};
    if (
      typeof email !== 'string' ||
      !EMAIL_REGEX.test(email.trim()) ||
      typeof otp !== 'string' ||
      !otp.trim() ||
      typeof newPassword !== 'string' ||
      !newPassword
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ email, mã OTP và mật khẩu mới.',
      });
    }

    const data = await resetPasswordWithOtp({ email, otp, newPassword });
    return res.status(200).json({
      success: true,
      message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay.',
      data,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
