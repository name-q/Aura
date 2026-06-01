import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { success, fail } from '../../utils/response.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/client/pages/:slug — 根据slug获取文章详情
router.get('/:slug', async (req: Request, res: Response) => {
  try {
    const article = await prisma.footerArticle.findUnique({
      where: { slug: req.params.slug },
      select: { title: true, content: true },
    });
    if (!article) {
      return fail(res, '页面不存在', 404);
    }
    success(res, article);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
