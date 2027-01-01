import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';

const uploadDir = path.resolve('uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    const safePrefix = file.fieldname === 'coverImage' ? 'cover' : 'avatar';
    const userId = req.user?.id || 'anon';
    cb(null, `${safePrefix}-${userId}-${Date.now()}${ext}`);
  },
});

function imageFilter(_req, file, cb) {
  if (!file.mimetype || !file.mimetype.startsWith('image/')) {
    const err = new Error('Chỉ cho phép tải lên tệp hình ảnh (PNG, JPG, WebP).');
    err.statusCode = 400;
    return cb(err);
  }
  return cb(null, true);
}

export const uploadProfileImages = multer({
  storage,
  fileFilter: imageFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per file
  },
}).fields([
  { name: 'avatar', maxCount: 1 },
  { name: 'coverImage', maxCount: 1 },
]);
