import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Compute Haversine distance in meters between two GPS coordinates.
 */
export function calculateDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in meters
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function getCampusConfig() {
  const lat = Number(process.env.CAMPUS_LAT ?? 13.7591);
  const lng = Number(process.env.CAMPUS_LNG ?? 109.2189);
  const radius = Number(process.env.CAMPUS_RADIUS_METERS ?? 500);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    !Number.isFinite(radius) ||
    radius <= 0
  ) {
    const err = new Error('Cấu hình tọa độ trường (CAMPUS_*) không hợp lệ.');
    err.statusCode = 500;
    throw err;
  }
  return { lat, lng, radius };
}

export async function checkInAtCampus({ userId, latitude, longitude }) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    const err = new Error('Tọa độ GPS không hợp lệ.');
    err.statusCode = 400;
    throw err;
  }

  const campus = getCampusConfig();
  const distanceMeters = calculateDistanceMeters(
    latitude,
    longitude,
    campus.lat,
    campus.lng
  );

  if (distanceMeters > campus.radius) {
    const err = new Error(
      `Bạn đang cách khuôn viên trường ${distanceMeters}m (vượt quá bán kính cho phép ${campus.radius}m).`
    );
    err.statusCode = 400;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    const checkin = await tx.campusCheckin.create({
      data: {
        userId,
        latitude,
        longitude,
        distanceMeters,
      },
    });

    const user = await tx.user.update({
      where: { id: userId },
      data: {
        checkinCount: { increment: 1 },
        lastCheckinAt: checkin.createdAt,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        checkinCount: true,
        lastCheckinAt: true,
      },
    });

    return { checkin, user, campusRadius: campus.radius };
  });
}

export async function rateMember({ raterId, targetUsername, score, comment }) {
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    const err = new Error('Điểm đánh giá uy tín phải là số nguyên từ 1 đến 5.');
    err.statusCode = 400;
    throw err;
  }

  const cleanTarget = targetUsername.trim();
  const targetUser = await prisma.user.findUnique({
    where: { username: cleanTarget },
    select: { id: true, username: true, fullName: true },
  });

  if (!targetUser) {
    const err = new Error(`Không tìm thấy thành viên "${cleanTarget}".`);
    err.statusCode = 404;
    throw err;
  }

  if (targetUser.id === raterId) {
    const err = new Error('Bạn không thể tự đánh giá độ uy tín của chính mình.');
    err.statusCode = 400;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    const rating = await tx.userRating.create({
      data: {
        raterId,
        targetUserId: targetUser.id,
        score,
        comment: comment?.trim() || null,
      },
    });

    const agg = await tx.userRating.aggregate({
      where: { targetUserId: targetUser.id },
      _avg: { score: true },
      _count: { id: true },
    });

    const avgScore = Number((agg._avg.score ?? 5).toFixed(2));
    const updatedTarget = await tx.user.update({
      where: { id: targetUser.id },
      data: {
        reputationScore: avgScore,
        ratingCount: agg._count.id,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        reputationScore: true,
        ratingCount: true,
      },
    });

    return { rating, targetUser: updatedTarget };
  });
}

export async function getReputationSummary(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      fullName: true,
      reputationScore: true,
      ratingCount: true,
      checkinCount: true,
      lastCheckinAt: true,
    },
  });

  if (!user) {
    const err = new Error('Không tìm thấy thành viên.');
    err.statusCode = 404;
    throw err;
  }

  const [recentRatings, recentCheckins] = await Promise.all([
    prisma.userRating.findMany({
      where: { targetUserId: userId },
      orderBy: { id: 'desc' },
      take: 20,
      include: {
        rater: { select: { id: true, username: true, fullName: true } },
      },
    }),
    prisma.campusCheckin.findMany({
      where: { userId },
      orderBy: { id: 'desc' },
      take: 10,
    }),
  ]);

  return { user, recentRatings, recentCheckins };
}
