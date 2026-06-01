import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { success, fail } from '../../utils/response.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/client/footer — 获取页脚结构（分类+文章标题和slug）
router.get('/', async (_req: Request, res: Response) => {
  try {
    const categories = await prisma.footerCategory.findMany({
      orderBy: { sort: 'asc' },
      include: {
        articles: {
          where: { showInFooter: true },
          orderBy: { sort: 'asc' },
          select: { id: true, title: true, slug: true },
        },
      },
    });
    success(res, categories);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
