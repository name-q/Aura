import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { authenticate } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';
import { getOssConfig, uploadToOss } from '../services/oss.service.js';
import { fixOriginalname } from '../utils/filename.js';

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

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowed = /\.(jpg|jpeg|png|gif|webp|svg|pdf)$/i;
  if (allowed.test(path.extname(fixOriginalname(file)))) {
    cb(null, true);
  } else {
    cb(new Error('不支持的文件格式'));
  }
};

const limits = { fileSize: 10 * 1024 * 1024 };

const localUpload = multer({ storage: localStorage, limits, fileFilter });
const memoryUpload = multer({ storage: memoryStorage, limits, fileFilter });

const router = Router();

router.use(authenticate);

/**
 * 生成文件名
 */
function generateFilename(originalname: string): string {
  const ext = path.extname(originalname);
  return `${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
}

/**
 * 处理单文件上传（自动判断 OSS 或本地）
 */
router.post('/image', async (req: Request, res: Response) => {
  try {
    const ossConfig = await getOssConfig();

    if (ossConfig) {
      // OSS 上传模式：使用内存存储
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
          fail(res, `OSS 上传失败: ${e.message}`, 500);
        }
      });
    } else {
      // 本地上传模式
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
 * 处理多文件上传（自动判断 OSS 或本地）
 */
router.post('/images', async (req: Request, res: Response) => {
  try {
    const ossConfig = await getOssConfig();

    if (ossConfig) {
      // OSS 上传模式
      memoryUpload.array('files', 10)(req, res, async (err) => {
        if (err) {
          return fail(res, err.message, 400);
        }
        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
          return fail(res, '请选择文件', 400);
        }

        try {
          const results = await Promise.all(
            files.map(async (f) => {
              const filename = generateFilename(fixOriginalname(f));
              const url = await uploadToOss(ossConfig, filename, f.buffer, f.mimetype);
              return { url, filename };
            })
          );
          success(res, results);
        } catch (e: any) {
          fail(res, `OSS 上传失败: ${e.message}`, 500);
        }
      });
    } else {
      // 本地上传模式
      localUpload.array('files', 10)(req, res, (err) => {
        if (err) {
          return fail(res, err.message, 400);
        }
        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
          return fail(res, '请选择文件', 400);
        }
        const urls = files.map((f) => ({
          url: `/uploads/${f.filename}`,
          filename: f.filename,
        }));
        success(res, urls);
      });
    }
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;

/**
 * 删除文件（OSS 或本地）
 */
router.delete('/image', async (req: Request, res: Response) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== 'string') {
      return fail(res, '请提供文件 URL', 400);
    }

    const ossConfig = await getOssConfig();

    if (ossConfig && url.includes('aliyuncs.com')) {
      // OSS 文件删除
      const { extractOssKeyFromUrl, deleteFromOss } = await import('../services/oss.service.js');
      const ossKey = extractOssKeyFromUrl(url);
      if (ossKey) {
        await deleteFromOss(ossConfig, ossKey);
      }
    } else if (url.startsWith('/uploads/')) {
      // 本地文件删除
      const fs = await import('fs');
      const filePath = path.resolve(uploadDir, url.replace('/uploads/', ''));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    success(res, null);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});
