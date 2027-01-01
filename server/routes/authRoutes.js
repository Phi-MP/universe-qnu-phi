import { Router } from 'express';
import {
  registerStudent,
  loginWithPassword,
  loginWithGoogle,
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

export default router;
