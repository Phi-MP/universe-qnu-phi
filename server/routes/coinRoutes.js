import { Router } from 'express';
import { auth } from '../middleware/authMiddleware.js';
import { LedgerService } from '../services/ledgerService.js';

const router = Router();

router.get('/history/:userId', auth, async (req, res, next) => {
  try {
    const targetUserId = Number(req.params.userId);
    if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Mã người dùng không hợp lệ.',
      });
    }

    if (req.user.id !== targetUserId && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xem lịch sử ví của người dùng khác.',
      });
    }

    const [entries, chainIntegrity] = await Promise.all([
      LedgerService.getHistoryByUser(targetUserId),
      LedgerService.verifyChainIntegrity(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        entries,
        chainIntegrity,
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
