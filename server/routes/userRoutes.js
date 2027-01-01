import { Router } from 'express';
import { auth } from '../middleware/authMiddleware.js';
import { uploadProfileImages } from '../middleware/uploadMiddleware.js';
import {
  getUserProfile,
  updateUserProfile,
} from '../services/profileService.js';

const router = Router();

router.use(auth);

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
