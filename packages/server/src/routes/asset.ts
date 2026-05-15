import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { randomUUID } from 'crypto';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize } from '../middlewares/auth.js';
import { success, paginated, fail } from '../utils/response.js';
import { qs, qn } from '../utils/query.js';
import { getOSSClient } from '../config/oss.js';

const prisma = new PrismaClient();
const router = Router();

// 使用内存存储，直接上传到 OSS
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(jpg|jpeg|png|gif|webp|svg|pdf|mp4|mp3|doc|docx|xls|xlsx|ppt|pptx|zip)$/i;
    if (allowed.test(path.extname(file.originalname))) {
      cb(null, true);
    } else {
      cb(new Error('不支持的文件格式'));
    }
  },
});

router.use(authenticate);

// ==================== 文件上传 ====================

// POST /api/admin/assets/upload - 上传文件到 OSS
router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return fail(res, '请选择文件', 400);
    }

    const file = req.file;
    const ext = path.extname(file.originalname);
    const datePrefix = new Date().toISOString().slice(0, 10).replace(/-/g, '/');
    const ossKey = `assets/${datePrefix}/${randomUUID().slice(0, 12)}${ext}`;

    const oss = getOSSClient();
    const result = await oss.put(ossKey, file.buffer, {
      mime: file.mimetype,
      headers: {
        'Content-Disposition': `inline; filename="${encodeURIComponent(file.originalname)}"`,
        'Cache-Control': 'max-age=31536000',
      },
    });

    const url = result.url;
    const folderId = qs(req.body.folderId) || null;

    // 保存到数据库
    const asset = await prisma.asset.create({
      data: {
        name: file.originalname,
        url,
        ossKey,
        folderId,
        size: file.size,
        mimeType: file.mimetype,
      },
    });

    success(res, asset);
  } catch (e: any) {
    fail(res, e.message || '上传失败', 500);
  }
});

// POST /api/admin/assets/upload/batch - 批量上传
router.post('/upload/batch', upload.array('files', 20), async (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return fail(res, '请选择文件', 400);
    }

    const folderId = qs(req.body.folderId) || null;
    const oss = getOSSClient();
    const results = [];

    for (const file of files) {
      const ext = path.extname(file.originalname);
      const datePrefix = new Date().toISOString().slice(0, 10).replace(/-/g, '/');
      const ossKey = `assets/${datePrefix}/${randomUUID().slice(0, 12)}${ext}`;

      const result = await oss.put(ossKey, file.buffer, {
        mime: file.mimetype,
        headers: {
          'Content-Disposition': `inline; filename="${encodeURIComponent(file.originalname)}"`,
          'Cache-Control': 'max-age=31536000',
        },
      });

      const asset = await prisma.asset.create({
        data: {
          name: file.originalname,
          url: result.url,
          ossKey,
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

// ==================== 素材列表 ====================

// GET /api/admin/assets - 素材列表（分页 + 文件夹筛选 + 搜索）
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const folderId = qs(req.query.folderId);
    const keyword = qs(req.query.keyword);
    const mimeType = qs(req.query.mimeType); // 按类型筛选: image, video, document

    const where: any = {};

    // 文件夹筛选
    if (folderId === 'root') {
      where.folderId = null; // 根目录下的文件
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

// ==================== 素材删除 ====================

// DELETE /api/admin/assets/:id - 删除素材（同时删 OSS 文件）
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const asset = await prisma.asset.findUnique({ where: { id } });
    if (!asset) {
      return fail(res, '素材不存在', 404);
    }

    // 删除 OSS 文件
    try {
      const oss = getOSSClient();
      await oss.delete(asset.ossKey);
    } catch (e) {
      // OSS 删除失败不阻塞数据库删除
      console.warn('OSS delete failed:', e);
    }

    // 删除数据库记录
    await prisma.asset.delete({ where: { id } });

    success(res, null);
  } catch (e: any) {
    fail(res, e.message || '删除失败', 500);
  }
});

// DELETE /api/admin/assets/batch/delete - 批量删除
router.post('/batch/delete', async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return fail(res, '请选择要删除的素材', 400);
    }

    const assets = await prisma.asset.findMany({
      where: { id: { in: ids } },
    });

    // 批量删除 OSS 文件
    try {
      const oss = getOSSClient();
      const ossKeys = assets.map((a) => a.ossKey);
      if (ossKeys.length > 0) {
        await oss.deleteMulti(ossKeys);
      }
    } catch (e) {
      console.warn('OSS batch delete failed:', e);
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

    // 如果文件夹下有子文件夹，不允许删除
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

    if (folderId) {
      const folder = await prisma.assetFolder.findUnique({ where: { id: folderId } });
      if (!folder) {
        return fail(res, '目标文件夹不存在', 404);
      }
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

interface FolderWithCount {
  id: string;
  name: string;
  parentId: string | null;
  sort: number;
  createdAt: Date;
  updatedAt: Date;
  _count: { assets: number };
}

interface FolderTreeNode extends Omit<FolderWithCount, '_count'> {
  assetCount: number;
  children: FolderTreeNode[];
}

function buildFolderTree(folders: FolderWithCount[]): FolderTreeNode[] {
  const map = new Map<string, FolderTreeNode>();
  const roots: FolderTreeNode[] = [];

  // 先创建所有节点
  for (const f of folders) {
    map.set(f.id, {
      id: f.id,
      name: f.name,
      parentId: f.parentId,
      sort: f.sort,
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
      assetCount: f._count.assets,
      children: [],
    });
  }

  // 构建树
  for (const f of folders) {
    const node = map.get(f.id)!;
    if (f.parentId && map.has(f.parentId)) {
      map.get(f.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export default router;
