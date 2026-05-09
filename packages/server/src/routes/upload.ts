import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { authenticate } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, '../../uploads');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${randomUUID().slice(0, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(jpg|jpeg|png|gif|webp|svg|pdf)$/i;
    if (allowed.test(path.extname(file.originalname))) {
      cb(null, true);
    } else {
      cb(new Error('不支持的文件格式'));
    }
  },
});

const router = Router();

router.use(authenticate);

// 单文件上传
router.post('/image', upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) {
    fail(res, '请选择文件', 400);
    return;
  }
  const url = `/uploads/${req.file.filename}`;
  success(res, { url, filename: req.file.filename });
});

// 多文件上传
router.post('/images', upload.array('files', 10), (req: Request, res: Response) => {
  const files = req.files as Express.Multer.File[];
  if (!files || files.length === 0) {
    fail(res, '请选择文件', 400);
    return;
  }
  const urls = files.map((f) => ({
    url: `/uploads/${f.filename}`,
    filename: f.filename,
  }));
  success(res, urls);
});

export default router;
