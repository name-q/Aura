import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize } from '../middlewares/auth.js';
import { success, paginated, fail } from '../utils/response.js';
import { qs, qn } from '../utils/query.js';
import { fixOriginalname } from '../utils/filename.js';
import {
  getOssConfig,
  uploadToOss,
  isOssUrl,
  extractOssKeyFromUrl,
  deleteFromOss,
  batchDeleteFromOss,
} from '../services/oss.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const prisma = new PrismaClient();
const router = Router();

// 素材上传目录（本地模式）
const assetUploadDir = path.resolve(__dirname, '../../uploads/assets');
if (!fs.existsSync(assetUploadDir)) {
  fs.mkdirSync(assetUploadDir, { recursive: true });
}

// 磁盘存储（本地模式）
const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dateDir = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const dir = path.join(assetUploadDir, dateDir);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(fixOriginalname(file));
    cb(null, `${randomUUID().slice(0, 12)}${ext}`);
  },
});

// 内存存储（OSS 模式）
const memoryStorage = multer.memoryStorage();

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowed = /\.(jpg|jpeg|png|gif|webp|svg|pdf|mp4|mp3|doc|docx|xls|xlsx|ppt|pptx|zip)$/i;
  if (allowed.test(path.extname(fixOriginalname(file)))) {
    cb(null, true);
  } else {
    cb(new Error('不支持的文件格式'));
  }
};

const limits = { fileSize: 20 * 1024 * 1024 }; // 20MB

const localUpload = multer({ storage: diskStorage, limits, fileFilter });
const memoryUpload = multer({ storage: memoryStorage, limits, fileFilter });

/**
 * 生成 OSS 文件路径
 */
function generateFilename(originalname: string): string {
  const dateDir = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const ext = path.extname(originalname);
  return `assets/${dateDir}/${randomUUID().slice(0, 12)}${ext}`;
}

router.use(authenticate);
router.use(authorize('decoration:view'));

// ==================== 文件上传（OSS 自动切换） ====================

// POST /api/admin/assets/upload - 上传文件
router.post('/upload', async (req: Request, res: Response) => {
  try {
    const ossConfig = await getOssConfig();

    if (ossConfig) {
      // OSS 上传模式
      memoryUpload.single('file')(req, res, async (err) => {
        if (err) return fail(res, err.message, 400);
        if (!req.file) return fail(res, '请选择文件', 400);

        try {
          const filename = generateFilename(fixOriginalname(req.file));
          const url = await uploadToOss(ossConfig, filename, req.file.buffer, req.file.mimetype);
          const folderId = qs(req.body.folderId) || null;

          const asset = await prisma.asset.create({
            data: {
              name: fixOriginalname(req.file),
              url,
              ossKey: filename,
              folderId,
              size: req.file.size,
              mimeType: req.file.mimetype,
            },
          });

          success(res, asset);
        } catch (e: any) {
          fail(res, `OSS 上传失败: ${e.message}`, 500);
        }
      });
    } else {
      // 本地上传模式
      localUpload.single('file')(req, res, async (err) => {
        if (err) return fail(res, err.message, 400);
        if (!req.file) return fail(res, '请选择文件', 400);

        try {
          const relativePath = path.relative(path.resolve(__dirname, '../../'), req.file.path).replace(/\\/g, '/');
          const url = `/${relativePath}`;
          const folderId = qs(req.body.folderId) || null;

          const asset = await prisma.asset.create({
            data: {
              name: fixOriginalname(req.file),
              url,
              ossKey: relativePath,
              folderId,
              size: req.file.size,
              mimeType: req.file.mimetype,
            },
          });

          success(res, asset);
        } catch (e: any) {
          fail(res, e.message || '上传失败', 500);
        }
      });
    }
  } catch (e: any) {
    fail(res, e.message || '上传失败', 500);
  }
});

// POST /api/admin/assets/upload/batch - 批量上传
router.post('/upload/batch', async (req: Request, res: Response) => {
  try {
    const ossConfig = await getOssConfig();

    if (ossConfig) {
      // OSS 批量上传
      memoryUpload.array('files', 20)(req, res, async (err) => {
        if (err) return fail(res, err.message, 400);
        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) return fail(res, '请选择文件', 400);

        try {
          const folderId = qs(req.body.folderId) || null;
          const results: any[] = [];

          for (const file of files) {
            const filename = generateFilename(fixOriginalname(file));
            const url = await uploadToOss(ossConfig, filename, file.buffer, file.mimetype);

            const asset = await prisma.asset.create({
              data: {
                name: fixOriginalname(file),
                url,
                ossKey: filename,
                folderId,
                size: file.size,
                mimeType: file.mimetype,
              },
            });
            results.push(asset);
          }

          success(res, results);
        } catch (e: any) {
          fail(res, `OSS 上传失败: ${e.message}`, 500);
        }
      });
    } else {
      // 本地批量上传
      localUpload.array('files', 20)(req, res, async (err) => {
        if (err) return fail(res, err.message, 400);
        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) return fail(res, '请选择文件', 400);

        try {
          const folderId = qs(req.body.folderId) || null;
          const results: any[] = [];

          for (const file of files) {
            const relativePath = path.relative(path.resolve(__dirname, '../../'), file.path).replace(/\\/g, '/');
            const url = `/${relativePath}`;

            const asset = await prisma.asset.create({
              data: {
                name: fixOriginalname(file),
                url,
                ossKey: relativePath,
                folderId,
                size: file.size,
                mimeType: file.mimetype,
              },
            });
            results.push(asset);
          }

          success(res, results);
        } catch (e: any) {
          fail(res, e.message || '上传失败', 500);
        }
      });
    }
  } catch (e: any) {
    fail(res, e.message || '上传失败', 500);
  }
});

// ==================== 素材列表 ====================

// GET /api/admin/assets - 素材列表（分页 + 文件夹筛选 + 搜索）
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const folderId = qs(req.query.folderId);
    const keyword = qs(req.query.keyword);
    const mimeType = qs(req.query.mimeType);

    const where: any = {};

    // 文件夹筛选
    if (folderId === 'root') {
      where.folderId = null;
    } else if (folderId) {
      where.folderId = folderId;
    }

    // 关键词搜索
    if (keyword) {
      where.name = { contains: keyword, mode: 'insensitive' };
    }

    // MIME 类型筛选
    if (mimeType) {
      if (mimeType === 'image') {
        where.mimeType = { startsWith: 'image/' };
      } else if (mimeType === 'video') {
        where.mimeType = { startsWith: 'video/' };
      } else if (mimeType === 'document') {
        where.mimeType = {
          in: [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          ],
        };
      }
    }

    const [list, total] = await Promise.all([
      prisma.asset.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { folder: { select: { id: true, name: true } } },
      }),
      prisma.asset.count({ where }),
    ]);

    paginated(res, list, total, page, pageSize);
  } catch (e: any) {
    fail(res, e.message || '查询失败', 500);
  }
});

// ==================== 素材删除（支持 OSS） ====================

// DELETE /api/admin/assets/:id - 删除素材
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const asset = await prisma.asset.findUnique({ where: { id } });
    if (!asset) {
      return fail(res, '素材不存在', 404);
    }

    // 删除存储文件
    if (isOssUrl(asset.url)) {
      // OSS 删除
      const ossConfig = await getOssConfig();
      if (ossConfig) {
        const ossKey = extractOssKeyFromUrl(asset.url) || asset.ossKey;
        if (ossKey) {
          await deleteFromOss(ossConfig, ossKey);
        }
      }
    } else {
      // 本地文件删除
      try {
        const filePath = path.resolve(__dirname, '../../', asset.ossKey);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (e) {
        console.warn('File delete failed:', e);
      }
    }

    // 删除数据库记录
    await prisma.asset.delete({ where: { id } });

    success(res, null);
  } catch (e: any) {
    fail(res, e.message || '删除失败', 500);
  }
});

// POST /api/admin/assets/batch/delete - 批量删除
router.post('/batch/delete', async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return fail(res, '请选择要删除的素材', 400);
    }

    const assets = await prisma.asset.findMany({
      where: { id: { in: ids } },
    });

    // 分离 OSS 和本地文件
    const ossKeys: string[] = [];
    const localAssets: typeof assets = [];

    for (const asset of assets) {
      if (isOssUrl(asset.url)) {
        const ossKey = extractOssKeyFromUrl(asset.url) || asset.ossKey;
        if (ossKey) ossKeys.push(ossKey);
      } else {
        localAssets.push(asset);
      }
    }

    // 批量删除 OSS 对象
    if (ossKeys.length > 0) {
      const ossConfig = await getOssConfig();
      if (ossConfig) {
        await batchDeleteFromOss(ossConfig, ossKeys);
      }
    }

    // 删除本地文件
    for (const asset of localAssets) {
      try {
        const filePath = path.resolve(__dirname, '../../', asset.ossKey);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (e) {
        console.warn('File delete failed:', e);
      }
    }

    // 批量删除数据库记录
    await prisma.asset.deleteMany({ where: { id: { in: ids } } });

    success(res, { deleted: ids.length });
  } catch (e: any) {
    fail(res, e.message || '删除失败', 500);
  }
});

// ==================== 文件夹管理 ====================

// POST /api/admin/assets/folders - 创建文件夹
router.post('/folders', async (req: Request, res: Response) => {
  try {
    const { name, parentId } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return fail(res, '文件夹名称不能为空', 400);
    }

    // 检查同级是否重名
    const existing = await prisma.assetFolder.findFirst({
      where: { name: name.trim(), parentId: parentId || null },
    });
    if (existing) {
      return fail(res, '同级目录下已存在同名文件夹', 400);
    }

    const folder = await prisma.assetFolder.create({
      data: {
        name: name.trim(),
        parentId: parentId || null,
      },
    });

    success(res, folder);
  } catch (e: any) {
    fail(res, e.message || '创建失败', 500);
  }
});

// GET /api/admin/assets/folders - 文件夹列表（树形）
router.get('/folders', async (req: Request, res: Response) => {
  try {
    const folders = await prisma.assetFolder.findMany({
      orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }],
      include: {
        _count: { select: { assets: true } },
      },
    });

    // 构建树形结构
    const tree = buildFolderTree(folders);
    success(res, tree);
  } catch (e: any) {
    fail(res, e.message || '查询失败', 500);
  }
});

// PUT /api/admin/assets/folders/:id - 重命名文件夹
router.put('/folders/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return fail(res, '文件夹名称不能为空', 400);
    }

    const folder = await prisma.assetFolder.findUnique({ where: { id } });
    if (!folder) {
      return fail(res, '文件夹不存在', 404);
    }

    // 检查同级是否重名
    const existing = await prisma.assetFolder.findFirst({
      where: { name: name.trim(), parentId: folder.parentId, id: { not: id } },
    });
    if (existing) {
      return fail(res, '同级目录下已存在同名文件夹', 400);
    }

    const updated = await prisma.assetFolder.update({
      where: { id },
      data: { name: name.trim() },
    });

    success(res, updated);
  } catch (e: any) {
    fail(res, e.message || '更新失败', 500);
  }
});

// DELETE /api/admin/assets/folders/:id - 删除文件夹
router.delete('/folders/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const folder = await prisma.assetFolder.findUnique({
      where: { id },
      include: {
        _count: { select: { assets: true, children: true } },
      },
    });

    if (!folder) {
      return fail(res, '文件夹不存在', 404);
    }

    if (folder._count.children > 0) {
      return fail(res, '请先删除子文件夹', 400);
    }

    // 文件夹下的素材移到根目录
    if (folder._count.assets > 0) {
      await prisma.asset.updateMany({
        where: { folderId: id },
        data: { folderId: null },
      });
    }

    await prisma.assetFolder.delete({ where: { id } });

    success(res, null);
  } catch (e: any) {
    fail(res, e.message || '删除失败', 500);
  }
});

// ==================== 素材移动 ====================

// PUT /api/admin/assets/:id/move - 移动素材到指定文件夹
router.put('/:id/move', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { folderId } = req.body; // null 表示移到根目录

    const asset = await prisma.asset.findUnique({ where: { id } });
    if (!asset) {
      return fail(res, '素材不存在', 404);
    }

    const updated = await prisma.asset.update({
      where: { id },
      data: { folderId: folderId || null },
    });

    success(res, updated);
  } catch (e: any) {
    fail(res, e.message || '移动失败', 500);
  }
});

// ==================== 辅助函数 ====================

function buildFolderTree(folders: any[]): any[] {
  const map = new Map<string, any>();
  const roots: any[] = [];

  for (const folder of folders) {
    map.set(folder.id, { ...folder, children: [] });
  }

  for (const folder of folders) {
    const node = map.get(folder.id);
    if (folder.parentId && map.has(folder.parentId)) {
      map.get(folder.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export default router;
