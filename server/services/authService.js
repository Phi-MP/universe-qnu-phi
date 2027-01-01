import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { PrismaClient } from '@prisma/client';
import { coinService } from './coinService.js';

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = 10;
const INITIAL_REGISTER_UC = 250;
const BCRYPT_PREFIX_REGEX = /^\$2[aby]\$\d{2}\$/;

const USER_PUBLIC_SELECT = {
  id: true,
  username: true,
  email: true,
  fullName: true,
  major: true,
  role: true,
  ucBalance: true,
  createdAt: true,
};

function sanitizeUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    major: user.major,
    role: user.role,
    ucBalance: user.ucBalance,
    createdAt: user.createdAt,
  };
}

export function issueToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error('Thiếu cấu hình JWT_SECRET trên máy chủ.');
    err.statusCode = 500;
    throw err;
  }
  return jwt.sign(
    {
      userId: user.id,
      username: user.username,
      role: user.role,
    },
    secret,
    { expiresIn: '7d' }
  );
}

/**
 * Validate password strength according to QNU password policy.
 */
export function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Mật khẩu phải có ít nhất 8 ký tự.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Mật khẩu phải chứa ít nhất 1 chữ cái viết hoa.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Mật khẩu phải chứa ít nhất 1 chữ cái viết thường.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Mật khẩu phải chứa ít nhất 1 chữ số.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt.';
  }
  return null;
}

export async function registerStudent({
  username,
  password,
  email,
  fullName,
  major,
}) {
  const cleanUsername = username.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanFullName = fullName.trim();
  const cleanMajor = major.trim();

  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    const err = new Error(passwordError);
    err.statusCode = 400;
    throw err;
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ username: cleanUsername }, { email: cleanEmail }],
    },
    select: { username: true, email: true },
  });

  if (existing) {
    const conflictMsg =
      existing.username === cleanUsername
        ? 'Tên đăng nhập đã tồn tại trong hệ thống.'
        : 'Email đã được sử dụng cho tài khoản khác.';
    const err = new Error(conflictMsg);
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const result = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        username: cleanUsername,
        email: cleanEmail,
        passwordHash,
        fullName: cleanFullName,
        major: cleanMajor,
        role: 'STUDENT',
        ucBalance: 0,
      },
      select: { id: true },
    });

    return coinService.credit({
      tx,
      userId: createdUser.id,
      amount: INITIAL_REGISTER_UC,
      type: 'REGISTER_BONUS',
      description: 'Thưởng khởi tạo tài khoản sinh viên mới (+250 UC)',
    });
  });

  return result;
}

/**
 * Login with username/password; automatically upgrades legacy non-bcrypt passwords.
 */
export async function loginWithPassword({ username, password }) {
  const cleanUsername = username.trim();
  const user = await prisma.user.findUnique({
    where: { username: cleanUsername },
  });

  if (!user) {
    const err = new Error('Tên đăng nhập hoặc mật khẩu không chính xác.');
    err.statusCode = 401;
    throw err;
  }

  let isMatch = false;
  if (BCRYPT_PREFIX_REGEX.test(user.passwordHash)) {
    isMatch = await bcrypt.compare(password, user.passwordHash);
  } else {
    isMatch = password === user.passwordHash;
    if (isMatch) {
      const upgradedHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: upgradedHash },
      });
    }
  }

  if (!isMatch) {
    const err = new Error('Tên đăng nhập hoặc mật khẩu không chính xác.');
    err.statusCode = 401;
    throw err;
  }

  const safeUser = sanitizeUser(user);
  const token = issueToken(safeUser);
  return { token, user: safeUser };
}

/**
 * Verify Google ID token and sign in or auto-provision student account with 250 UC.
 */
export async function loginWithGoogle({ credential }) {
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  if (!googleClientId) {
    const err = new Error('Máy chủ chưa cấu hình GOOGLE_CLIENT_ID.');
    err.statusCode = 500;
    throw err;
  }

  const client = new OAuth2Client(googleClientId);
  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    const err = new Error('Xác thực Google không hợp lệ hoặc đã hết hạn.');
    err.statusCode = 401;
    throw err;
  }

  if (!payload || !payload.email || !payload.email_verified) {
    const err = new Error('Tài khoản Google chưa xác minh email.');
    err.statusCode = 401;
    throw err;
  }

  const email = payload.email.toLowerCase();
  const googleId = payload.sub;
  const fullName = payload.name || email.split('@')[0];

  let user = await prisma.user.findFirst({
    where: {
      OR: [{ googleId }, { email }],
    },
    select: USER_PUBLIC_SELECT,
  });

  if (user) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { googleId },
      select: USER_PUBLIC_SELECT,
    });
  } else {
    const baseUsername = email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '');
    const suffix = crypto.randomBytes(2).toString('hex');
    const username = `${baseUsername}_${suffix}`;
    const randomHash = await bcrypt.hash(
      crypto.randomBytes(24).toString('hex'),
      BCRYPT_ROUNDS
    );

    const created = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          username,
          email,
          googleId,
          passwordHash: randomHash,
          fullName,
          major: 'Chưa cập nhật',
          role: 'STUDENT',
          ucBalance: 0,
        },
        select: { id: true },
      });

      return coinService.credit({
        tx,
        userId: newUser.id,
        amount: INITIAL_REGISTER_UC,
        type: 'REGISTER_BONUS',
        description: 'Thưởng khởi tạo tài khoản Google OAuth2 (+250 UC)',
      });
    });

    user = created.user;
  }

  const token = issueToken(user);
  return { token, user };
}

/**
 * Seed 1 ADMIN account from .env idempotently on server startup.
 */
export async function seedAdminAccount() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const fullName = process.env.ADMIN_FULLNAME?.trim() || 'Quản trị viên QNU';

  if (!username || !password || !email) {
    return null;
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
    select: { id: true, username: true },
  });

  if (existing) {
    return existing;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  return prisma.user.create({
    data: {
      username,
      email,
      passwordHash,
      fullName,
      major: 'Quản trị hệ thống',
      role: 'ADMIN',
      ucBalance: 0,
    },
    select: USER_PUBLIC_SELECT,
  });
}
