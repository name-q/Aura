import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { success, fail } from '../../utils/response.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/client/footer — 获取页脚结构（标题+副标题+分类+文章）
router.get('/', async (_req: Request, res: Response) => {
  try {
    const [categories, configs] = await Promise.all([
      prisma.footerCategory.findMany({
        orderBy: { sort: 'asc' },
        include: {
          articles: {
            where: { showInFooter: true },
            orderBy: { sort: 'asc' },
            select: { id: true, title: true, slug: true },
          },
        },
      }),
      prisma.systemConfig.findMany({
        where: { key: { in: ['footer:title', 'footer:subtitle'] } },
      }),
    ]);

    const configMap: Record<string, string> = {};
    for (const c of configs) configMap[c.key] = c.value;

    success(res, {
      title: configMap['footer:title'] || '',
      subtitle: configMap['footer:subtitle'] || '',
      categories,
    });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
