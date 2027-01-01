import { Router } from 'express';
import { auth } from '../middleware/authMiddleware.js';
import { coinService } from '../services/coinService.js';

const router = Router();

router.use(auth);

router.get('/balance', async (req, res, next) => {
  try {
    const user = await coinService.getBalance(req.user.id);
    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/topup', async (req, res, next) => {
  try {
    const amount = Number(req.body?.amount);
    const description =
      typeof req.body?.description === 'string' ? req.body.description : '';
    const result = await coinService.topUp(req.user.id, amount, description);
    return res.status(201).json({
      success: true,
      message: `Nạp thành công ${amount} xu UC vào ví!`,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/withdraw', async (req, res, next) => {
  try {
    const amount = Number(req.body?.amount);
    const description =
      typeof req.body?.description === 'string' ? req.body.description : '';
    const result = await coinService.withdraw(req.user.id, amount, description);
    return res.status(201).json({
      success: true,
      message: `Rút thành công ${amount} xu UC khỏi ví!`,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/transfer', async (req, res, next) => {
  try {
    const { toUsername, description } = req.body || {};
    const amount = Number(req.body?.amount);

    if (typeof toUsername !== 'string' || !toUsername.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên đăng nhập người nhận.',
      });
    }

    const result = await coinService.transfer({
      fromUserId: req.user.id,
      toUsername,
      amount,
      description: typeof description === 'string' ? description : '',
    });

    return res.status(201).json({
      success: true,
      message: `Chuyển thành công ${amount} xu UC tới ${toUsername.trim()}!`,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
