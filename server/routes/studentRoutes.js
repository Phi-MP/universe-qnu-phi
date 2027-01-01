import { Router } from 'express';
import { auth } from '../middleware/authMiddleware.js';
import {
  getStudentProgramAndProgress,
  seedSampleProgram,
} from '../services/programService.js';

const router = Router();

router.use(auth);

router.get('/program/:userId', async (req, res, next) => {
  try {
    const targetUserId = Number(req.params.userId);
    if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Mã sinh viên không hợp lệ.',
      });
    }

    if (req.user.id !== targetUserId && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xem chương trình đào tạo của sinh viên khác.',
      });
    }

    const data = await getStudentProgramAndProgress(targetUserId);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/seed', async (req, res, next) => {
  try {
    const data = await seedSampleProgram(req.user.id);
    return res.status(201).json({
      success: true,
      message: 'Đã nạp dữ liệu mẫu QNU cho chương trình đào tạo (HK 1–8)!',
      data,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
