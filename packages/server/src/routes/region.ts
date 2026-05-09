import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { success, fail } from '../utils/response.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/regions - 地区查询（公开接口，无需认证）
// 参数：
//   level=1       获取所有省
//   parentCode=xx 获取某个地区的子级
//   keyword=xx    按名称搜索
router.get('/', async (req: Request, res: Response) => {
  try {
    const { level, parentCode, keyword } = req.query;

    // 按关键词搜索
    if (keyword && typeof keyword === 'string') {
      const list = await prisma.region.findMany({
        where: {
          name: { contains: keyword },
        },
        orderBy: { code: 'asc' },
        take: 50,
      });
      return success(res, list);
    }

    // 按 parentCode 获取子级
    if (parentCode && typeof parentCode === 'string') {
      const list = await prisma.region.findMany({
        where: { parentCode },
        orderBy: { code: 'asc' },
      });
      return success(res, list);
    }

    // 按 level 获取
    if (level) {
      const lv = parseInt(level as string, 10);
      if (isNaN(lv) || lv < 1 || lv > 3) {
        return fail(res, 'level 参数无效，应为 1-3');
      }
      const list = await prisma.region.findMany({
        where: { level: lv },
        orderBy: { code: 'asc' },
      });
      return success(res, list);
    }

    // 默认返回所有省份
    const list = await prisma.region.findMany({
      where: { level: 1 },
      orderBy: { code: 'asc' },
    });
    success(res, list);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
