import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';

const prisma = new PrismaClient();
const router = Router();

router.use(authenticate);

// Helper: 获取 enterpriseId（admin 用户可能没有，fallback 到第一个企业）
async function resolveEnterpriseId(req: Request): Promise<string | null> {
  const user = (req as any).user;
  if (user.enterpriseId) return user.enterpriseId;
  // 单企业系统 fallback
  const first = await prisma.enterprise.findFirst({ select: { id: true } });
  return first?.id || null;
}

// ==================== 页脚配置（标题/副标题） ====================

// GET /api/footer/config - 获取页脚标题配置
router.get('/config', authorize('decoration:view'), async (_req: Request, res: Response) => {
  try {
    const configs = await prisma.systemConfig.findMany({
      where: { key: { in: ['footer:title', 'footer:subtitle'] } },
    });
    const result: Record<string, string> = {};
    for (const c of configs) result[c.key] = c.value;
    success(res, {
      title: result['footer:title'] || '',
      subtitle: result['footer:subtitle'] || '',
    });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/footer/config - 更新页脚标题配置
router.put('/config', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const { title, subtitle } = req.body;
    const updates = [
      { key: 'footer:title', value: title ?? '', group: 'footer' },
      { key: 'footer:subtitle', value: subtitle ?? '', group: 'footer' },
    ];
    for (const item of updates) {
      await prisma.systemConfig.upsert({
        where: { key: item.key },
        update: { value: item.value },
        create: { key: item.key, value: item.value, group: item.group },
      });
    }
    success(res, { title: title ?? '', subtitle: subtitle ?? '' }, '保存成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// ==================== 分类 CRUD ====================

// 获取所有分类（含文章列表）
router.get('/categories', authorize('decoration:view'), async (req: Request, res: Response) => {
  try {
    const enterpriseId = await resolveEnterpriseId(req);
    if (!enterpriseId) return success(res, []);
    const categories = await prisma.footerCategory.findMany({
      where: { enterpriseId },
      include: {
        articles: {
          orderBy: { sort: 'asc' },
          select: { id: true, title: true, slug: true, showInFooter: true, sort: true, content: true },
        },
      },
      orderBy: { sort: 'asc' },
    });
    success(res, categories);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 创建分类
router.post('/categories', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const enterpriseId = await resolveEnterpriseId(req);
    if (!enterpriseId) return fail(res, '无法确定企业信息', 400);
    const { name } = req.body;
    if (!name?.trim()) {
      return fail(res, '分类名称不能为空');
    }
    const maxSort = await prisma.footerCategory.aggregate({
      where: { enterpriseId },
      _max: { sort: true },
    });
    const category = await prisma.footerCategory.create({
      data: {
        name: name.trim(),
        sort: (maxSort._max.sort ?? -1) + 1,
        enterpriseId,
      },
    });
    success(res, category, '创建成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 批量排序分类 — 必须在 :id 路由之前
router.put('/categories/sort', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return fail(res, '排序数据不能为空');
    }
    await prisma.$transaction(
      ids.map((id: string, index: number) =>
        prisma.footerCategory.update({ where: { id }, data: { sort: index } })
      )
    );
    success(res, null, '排序成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 更新分类
router.put('/categories/:id', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const enterpriseId = await resolveEnterpriseId(req);
    const { name } = req.body;
    if (!name?.trim()) {
      return fail(res, '分类名称不能为空');
    }
    const existing = await prisma.footerCategory.findFirst({
      where: { id: req.params.id, enterpriseId: enterpriseId || undefined },
    });
    if (!existing) {
      return fail(res, '分类不存在', 404);
    }
    const category = await prisma.footerCategory.update({
      where: { id: req.params.id },
      data: { name: name.trim() },
    });
    success(res, category, '更新成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 删除分类（级联删除文章）
router.delete('/categories/:id', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const enterpriseId = await resolveEnterpriseId(req);
    const existing = await prisma.footerCategory.findFirst({
      where: { id: req.params.id, enterpriseId: enterpriseId || undefined },
    });
    if (!existing) {
      return fail(res, '分类不存在', 404);
    }
    await prisma.footerCategory.delete({ where: { id: req.params.id } });
    success(res, null, '删除成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// ==================== 文章 CRUD ====================

const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// 创建文章
router.post('/articles', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const enterpriseId = await resolveEnterpriseId(req);
    if (!enterpriseId) return fail(res, '无法确定企业信息', 400);
    const { categoryId, title, slug, content, showInFooter } = req.body;
    if (!categoryId || !title?.trim() || !slug?.trim()) {
      return fail(res, '分类、标题和slug不能为空');
    }
    if (!SLUG_REGEX.test(slug)) {
      return fail(res, 'slug只允许英文小写、数字和连字符');
    }
    const category = await prisma.footerCategory.findFirst({
      where: { id: categoryId, enterpriseId },
    });
    if (!category) {
      return fail(res, '分类不存在', 404);
    }
    const existingSlug = await prisma.footerArticle.findUnique({ where: { slug } });
    if (existingSlug) {
      return fail(res, '该slug已被使用');
    }
    const maxSort = await prisma.footerArticle.aggregate({
      where: { categoryId },
      _max: { sort: true },
    });
    const article = await prisma.footerArticle.create({
      data: {
        categoryId,
        title: title.trim(),
        slug: slug.trim(),
        content: content || '',
        showInFooter: showInFooter !== false,
        sort: (maxSort._max.sort ?? -1) + 1,
        enterpriseId,
      },
    });
    success(res, article, '创建成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 批量排序文章 — 必须在 :id 路由之前
router.put('/articles/sort', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return fail(res, '排序数据不能为空');
    }
    await prisma.$transaction(
      ids.map((id: string, index: number) =>
        prisma.footerArticle.update({ where: { id }, data: { sort: index } })
      )
    );
    success(res, null, '排序成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 更新文章
router.put('/articles/:id', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const enterpriseId = await resolveEnterpriseId(req);
    const { title, slug, content, showInFooter, categoryId } = req.body;
    const existing = await prisma.footerArticle.findFirst({
      where: { id: req.params.id, enterpriseId: enterpriseId || undefined },
    });
    if (!existing) {
      return fail(res, '文章不存在', 404);
    }
    if (slug !== undefined) {
      if (!slug?.trim()) {
        return fail(res, 'slug不能为空');
      }
      if (!SLUG_REGEX.test(slug)) {
        return fail(res, 'slug只允许英文小写、数字和连字符');
      }
      if (slug !== existing.slug) {
        const existingSlug = await prisma.footerArticle.findUnique({ where: { slug } });
        if (existingSlug) {
          return fail(res, '该slug已被使用');
        }
      }
    }
    const article = await prisma.footerArticle.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(slug !== undefined && { slug: slug.trim() }),
        ...(content !== undefined && { content }),
        ...(showInFooter !== undefined && { showInFooter }),
        ...(categoryId !== undefined && { categoryId }),
      },
    });
    success(res, article, '保存成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 删除文章
router.delete('/articles/:id', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const enterpriseId = await resolveEnterpriseId(req);
    const existing = await prisma.footerArticle.findFirst({
      where: { id: req.params.id, enterpriseId: enterpriseId || undefined },
    });
    if (!existing) {
      return fail(res, '文章不存在', 404);
    }
    await prisma.footerArticle.delete({ where: { id: req.params.id } });
    success(res, null, '删除成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
