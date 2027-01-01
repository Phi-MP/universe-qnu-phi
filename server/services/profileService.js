import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_PRIVACY = {
  showEmail: true,
  showHometown: true,
  showDateOfBirth: false,
  showGender: true,
};

const PROFILE_SELECT = {
  id: true,
  username: true,
  email: true,
  fullName: true,
  major: true,
  role: true,
  ucBalance: true,
  avatarUrl: true,
  coverUrl: true,
  hometown: true,
  dateOfBirth: true,
  gender: true,
  privacySettings: true,
  createdAt: true,
  updatedAt: true,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parsePrivacySettings(raw) {
  if (!raw) return { ...DEFAULT_PRIVACY };
  if (typeof raw === 'object') {
    return {
      showEmail: Boolean(raw.showEmail ?? DEFAULT_PRIVACY.showEmail),
      showHometown: Boolean(raw.showHometown ?? DEFAULT_PRIVACY.showHometown),
      showDateOfBirth: Boolean(
        raw.showDateOfBirth ?? DEFAULT_PRIVACY.showDateOfBirth
      ),
      showGender: Boolean(raw.showGender ?? DEFAULT_PRIVACY.showGender),
    };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      showEmail: Boolean(parsed.showEmail ?? DEFAULT_PRIVACY.showEmail),
      showHometown: Boolean(parsed.showHometown ?? DEFAULT_PRIVACY.showHometown),
      showDateOfBirth: Boolean(
        parsed.showDateOfBirth ?? DEFAULT_PRIVACY.showDateOfBirth
      ),
      showGender: Boolean(parsed.showGender ?? DEFAULT_PRIVACY.showGender),
    };
  } catch {
    return { ...DEFAULT_PRIVACY };
  }
}

export function formatProfile(user, isOwnerOrAdmin = true) {
  const privacy = parsePrivacySettings(user.privacySettings);
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    major: user.major,
    role: user.role,
    ucBalance: isOwnerOrAdmin ? user.ucBalance : undefined,
    avatarUrl: user.avatarUrl,
    coverUrl: user.coverUrl,
    email: isOwnerOrAdmin || privacy.showEmail ? user.email : null,
    hometown: isOwnerOrAdmin || privacy.showHometown ? user.hometown : null,
    dateOfBirth:
      isOwnerOrAdmin || privacy.showDateOfBirth ? user.dateOfBirth : null,
    gender: isOwnerOrAdmin || privacy.showGender ? user.gender : null,
    privacySettings: privacy,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function getUserProfile(targetUserId, requester) {
  const user = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: PROFILE_SELECT,
  });

  if (!user) {
    const err = new Error('Không tìm thấy hồ sơ người dùng.');
    err.statusCode = 404;
    throw err;
  }

  const isOwnerOrAdmin =
    requester?.id === targetUserId || requester?.role === 'ADMIN';
  return formatProfile(user, isOwnerOrAdmin);
}

export async function updateUserProfile(targetUserId, payload, files) {
  const existing = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: PROFILE_SELECT,
  });

  if (!existing) {
    const err = new Error('Không tìm thấy hồ sơ người dùng.');
    err.statusCode = 404;
    throw err;
  }

  const updateData = {};

  if (typeof payload.fullName === 'string') {
    const clean = payload.fullName.trim();
    if (!clean) {
      const err = new Error('Họ và tên không được để trống.');
      err.statusCode = 400;
      throw err;
    }
    updateData.fullName = clean;
  }

  if (typeof payload.email === 'string') {
    const cleanEmail = payload.email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      const err = new Error('Địa chỉ email không đúng định dạng.');
      err.statusCode = 400;
      throw err;
    }
    if (cleanEmail !== existing.email) {
      const conflict = await prisma.user.findUnique({
        where: { email: cleanEmail },
        select: { id: true },
      });
      if (conflict && conflict.id !== targetUserId) {
        const err = new Error('Email này đã được sử dụng bởi tài khoản khác.');
        err.statusCode = 409;
        throw err;
      }
      updateData.email = cleanEmail;
    }
  }

  if (typeof payload.major === 'string' && payload.major.trim()) {
    updateData.major = payload.major.trim();
  }

  if (typeof payload.hometown === 'string') {
    updateData.hometown = payload.hometown.trim() || null;
  }

  if (typeof payload.dateOfBirth === 'string') {
    updateData.dateOfBirth = payload.dateOfBirth.trim() || null;
  }

  if (typeof payload.gender === 'string') {
    const allowedGenders = ['', 'Nam', 'Nữ', 'Khác'];
    const cleanGender = payload.gender.trim();
    if (!allowedGenders.includes(cleanGender)) {
      const err = new Error('Giới tính không hợp lệ (Nam, Nữ, Khác).');
      err.statusCode = 400;
      throw err;
    }
    updateData.gender = cleanGender || null;
  }

  if (payload.privacySettings !== undefined) {
    const parsed = parsePrivacySettings(payload.privacySettings);
    updateData.privacySettings = JSON.stringify(parsed);
  }

  if (files?.avatar?.[0]) {
    updateData.avatarUrl = `/uploads/${files.avatar[0].filename}`;
  }
  if (files?.coverImage?.[0]) {
    updateData.coverUrl = `/uploads/${files.coverImage[0].filename}`;
  }

  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data: updateData,
    select: PROFILE_SELECT,
  });

  return formatProfile(updated, true);
}
