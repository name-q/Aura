import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { success, fail } from '../utils/response.js';
import { getOssConfig, uploadToOss } from '../services/oss.service.js';
import { fixOriginalname } from '../utils/filename.js';
import { redisClient } from '../utils/redis.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, '../../uploads');

// 本地存储配置
const localStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(fixOriginalname(file));
    cb(null, `${Date.now()}-${randomUUID().slice(0, 8)}${ext}`);
  },
});

// 内存存储（用于 OSS 上传）
const memoryStorage = multer.memoryStorage();

// 仅允许图片格式
const imageFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowed = /\.(jpg|jpeg|png|webp)$/i;
  if (allowed.test(path.extname(fixOriginalname(file)))) {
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
          const filename = generateFilename(fixOriginalname(req.file));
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


/**
 * POST /api/upload/public-image-verified — 验证码验证后上传（注册页使用）
 * 需要传 phone + smsCode 参数，先验证短信验证码通过才允许上传
 * 验证码验证不消耗（后续注册还要用）
 */
router.post('/public-image-verified', async (req: Request, res: Response) => {
  try {
    const ossConfig = await getOssConfig();

    // 先用 multer 解析 multipart form data
    const upload = ossConfig ? memoryUpload : localUpload;

    upload.single('file')(req, res, async (err) => {
      if (err) {
        return fail(res, err.message, 400);
      }

      // 从 body 中获取 phone 和 smsCode（multipart 中的字段）
      const { phone, smsCode } = req.body;

      if (!phone || !smsCode) {
        return fail(res, '请提供手机号和验证码', 400);
      }

      // 验证手机号格式
      if (!/^1[3-9]\d{9}$/.test(phone)) {
        return fail(res, '手机号格式不正确', 400);
      }

      // 验证码长度
      if (smsCode.length !== 6) {
        return fail(res, '验证码为6位数字', 400);
      }

      // 校验验证码（不消耗）
      const { SmsService } = await import('../services/sms.service.js');
      const verifyResult = await SmsService.checkCode(phone, smsCode, 'register');
      if (!verifyResult.success) {
        return fail(res, verifyResult.message, 400);
      }

      if (!req.file) {
        return fail(res, '请选择文件', 400);
      }

      // 上传文件
      if (ossConfig) {
        try {
          const filename = generateFilename(fixOriginalname(req.file));
          const url = await uploadToOss(ossConfig, filename, req.file.buffer, req.file.mimetype);
          success(res, { url, filename });
        } catch (e: any) {
          fail(res, `上传失败: ${e.message}`, 500);
        }
      } else {
        const url = `/uploads/${(req.file as any).filename}`;
        success(res, { url, filename: (req.file as any).filename });
      }
    });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
