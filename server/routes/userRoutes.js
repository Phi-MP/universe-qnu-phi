import { Router } from 'express';
import { auth } from '../middleware/authMiddleware.js';
import { uploadProfileImages } from '../middleware/uploadMiddleware.js';
import {
  getUserProfile,
  updateUserProfile,
} from '../services/profileService.js';
import {
  checkInAtCampus,
  getReputationSummary,
  rateMember,
} from '../services/reputationService.js';

const router = Router();

router.use(auth);

router.post('/checkin', async (req, res, next) => {
  try {
    const latitude = Number(req.body?.latitude);
    const longitude = Number(req.body?.longitude);
    const data = await checkInAtCampus({
      userId: req.user.id,
      latitude,
      longitude,
    });
    return res.status(201).json({
      success: true,
      message: `Check-in tại trường thành công (cách tâm trường ${data.checkin.distanceMeters}m)!`,
      data,
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/rate', async (req, res, next) => {
  try {
    const { targetUsername, comment } = req.body || {};
    const score = Number(req.body?.score);

    if (typeof targetUsername !== 'string' || !targetUsername.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên đăng nhập thành viên cần đánh giá.',
      });
    }

    const data = await rateMember({
      raterId: req.user.id,
      targetUsername,
      score,
      comment: typeof comment === 'string' ? comment : '',
    });

    return res.status(201).json({
      success: true,
      message: `Đã gửi đánh giá uy tín (${score}/5 sao) cho ${data.targetUser.fullName}!`,
      data,
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/reputation/:userId', async (req, res, next) => {
  try {
    const targetId = Number(req.params.userId);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Mã người dùng không hợp lệ.',
      });
    }

    const data = await getReputationSummary(targetId);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Mã người dùng không hợp lệ.',
      });
    }

    const user = await getUserProfile(targetId, req.user);
    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
});

router.put('/:id', uploadProfileImages, async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Mã người dùng không hợp lệ.',
      });
    }

    if (req.user.id !== targetId && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền chỉnh sửa hồ sơ của người dùng khác.',
      });
    }

    const user = await updateUserProfile(targetId, req.body || {}, req.files);
    return res.status(200).json({
      success: true,
      message: 'Cập nhật hồ sơ cá nhân thành công!',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
