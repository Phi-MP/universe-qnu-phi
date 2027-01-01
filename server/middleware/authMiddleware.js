import jwt from 'jsonwebtoken';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error('Thiếu cấu hình JWT_SECRET trên máy chủ.');
    err.statusCode = 500;
    throw err;
  }
  return secret;
}

export function auth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Vui lòng đăng nhập để tiếp tục.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Token xác thực không hợp lệ.',
      });
    }

    const payload = jwt.verify(token, getJwtSecret());
    req.user = {
      id: payload.userId,
      username: payload.username,
      role: payload.role,
    };
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.',
    });
  }
}

export function isAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Bạn không có quyền quản trị để thực hiện thao tác này.',
    });
  }
  return next();
}
