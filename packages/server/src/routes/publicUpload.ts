import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { success, fail } from '../utils/response.js';
import { getOssConfig, uploadToOss } from '../services/oss.service.js';
import { redisClient } from '../utils/redis.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, '../../uploads');

// 本地存储配置
const localStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${randomUUID().slice(0, 8)}${ext}`);
  },
});

// 内存存储（用于 OSS 上传）
const memoryStorage = multer.memoryStorage();

// 仅允许图片格式
const imageFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowed = /\.(jpg|jpeg|png|webp)$/i;
  if (allowed.test(path.extname(file.originalname))) {
    cb(null, true);
  } else {
    cb(new Error('仅支持 jpg/png/webp 格式'));
  }
};

// 最大 5MB
const limits = { fileSize: 5 * 1024 * 1024 };

const localUpload = multer({ storage: localStorage, limits, fileFilter: imageFilter });
const memoryUpload = multer({ storage: memoryStorage, limits, fileFilter: imageFilter });

const router = Router();

/**
 * IP 频率限制中间件：每 IP 每分钟最多 5 次
 */
async function ipRateLimit(req: Request, res: Response, next: Function) {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `ratelimit:public-upload:${ip}`;
    const current = await redisClient.incr(key);
    if (current === 1) {
      await redisClient.expire(key, 60);
    }
    if (current > 5) {
      return fail(res, '上传频率过高，请稍后再试', 429);
    }
    next();
  } catch {
    // Redis 不可用时放行
    next();
  }
}

/**
 * 生成文件名
 */
function generateFilename(originalname: string): string {
  const ext = path.extname(originalname);
  return `license/${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
}

/**
 * POST /api/upload/public-image — 公开上传接口（无需认证）
 * 用于注册时上传营业执照等资质图片
 */
router.post('/public-image', ipRateLimit as any, async (req: Request, res: Response) => {
  try {
    const ossConfig = await getOssConfig();

    if (ossConfig) {
      memoryUpload.single('file')(req, res, async (err) => {
        if (err) {
          return fail(res, err.message, 400);
        }
        if (!req.file) {
          return fail(res, '请选择文件', 400);
        }

        try {
          const filename = generateFilename(req.file.originalname);
          const url = await uploadToOss(ossConfig, filename, req.file.buffer, req.file.mimetype);
          success(res, { url, filename });
        } catch (e: any) {
          fail(res, `上传失败: ${e.message}`, 500);
        }
      });
    } else {
      localUpload.single('file')(req, res, (err) => {
        if (err) {
          return fail(res, err.message, 400);
        }
        if (!req.file) {
          return fail(res, '请选择文件', 400);
        }
        const url = `/uploads/${req.file.filename}`;
        success(res, { url, filename: req.file.filename });
      });
    }
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
