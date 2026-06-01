import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { PrismaClient } from '@prisma/client';
import { clientAuth } from '../../middlewares/clientAuth.js';
import { success, fail } from '../../utils/response.js';
import { getOssConfig, uploadToOss } from '../../services/oss.service.js';
import { fixOriginalname } from '../../utils/filename.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, '../../../uploads');

const router = Router();
const prisma = new PrismaClient();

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

const limits = { fileSize: 5 * 1024 * 1024 };

const localUpload = multer({ storage: localStorage, limits, fileFilter: imageFilter });
const memoryUpload = multer({ storage: memoryStorage, limits, fileFilter: imageFilter });

/**
 * 生成文件名
 */
function generateFilename(originalname: string): string {
  const ext = path.extname(originalname);
  return `license/${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
}

/**
 * PUT /api/client/enterprise/license-image — 上传/更新企业资质图片
 */
router.put('/license-image', clientAuth, async (req: Request, res: Response) => {
  try {
    const enterpriseId = req.client!.enterpriseId;
    if (!enterpriseId) {
      return fail(res, '未关联企业', 400);
    }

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

          await prisma.enterprise.update({
            where: { id: enterpriseId },
            data: { licenseImage: url },
          });

          success(res, { url }, '上传成功');
        } catch (e: any) {
          fail(res, `上传失败: ${e.message}`, 500);
        }
      });
    } else {
      localUpload.single('file')(req, res, async (err) => {
        if (err) {
          return fail(res, err.message, 400);
        }
        if (!req.file) {
          return fail(res, '请选择文件', 400);
        }

        try {
          const url = `/uploads/${req.file.filename}`;

          await prisma.enterprise.update({
            where: { id: enterpriseId },
            data: { licenseImage: url },
          });

          success(res, { url }, '上传成功');
        } catch (e: any) {
          fail(res, `上传失败: ${e.message}`, 500);
        }
      });
    }
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
