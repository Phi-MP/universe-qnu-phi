import { Router } from 'express';
import { auth } from '../middleware/authMiddleware.js';
import { uploadProfileImages } from '../middleware/uploadMiddleware.js';
import {
  getUserProfile,
  updateUserProfile,
} from '../services/profileService.js';

const router = Router();

router.use(auth);

router.get('/profile', async (req, res, next) => {
  try {
    const user = await getUserProfile(req.user.id, req.user);
    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
});

router.put('/profile', uploadProfileImages, async (req, res, next) => {
  try {
    const user = await updateUserProfile(req.user.id, req.body || {}, req.files);
    return res.status(200).json({
      success: true,
      message: 'Cập nhật hồ sơ sinh viên thành công!',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
