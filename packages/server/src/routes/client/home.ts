import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { success, fail } from '../../utils/response.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/client/home - 首页聚合数据
router.get('/', async (_req: Request, res: Response) => {
  try {
    // 并行获取首页各模块数据
    const [banners, categories, hotProducts, newProducts] = await Promise.all([
      // 轮播图：从系统配置获取
      getBanners(),
      // 推荐分类：取顶级分类（有图标的优先）
      prisma.category.findMany({
        where: { parentId: null, status: true },
        select: { id: true, name: true, icon: true },
        orderBy: { sort: 'desc' },
        take: 10,
      }),
      // 热门商品：按销量排序
      prisma.product.findMany({
        where: { status: 'ON_SALE' },
        include: {
          images: {
            where: { type: 'MAIN' },
            orderBy: { sort: 'asc' },
            take: 1,
          },
          skus: {
            where: { status: true },
            orderBy: { price: 'asc' },
            take: 1,
          },
        },
        orderBy: { salesCount: 'desc' },
        take: 10,
      }),
      // 新品上架：按创建时间排序
      prisma.product.findMany({
        where: { status: 'ON_SALE' },
        include: {
          images: {
            where: { type: 'MAIN' },
            orderBy: { sort: 'asc' },
            take: 1,
          },
          skus: {
            where: { status: true },
            orderBy: { price: 'asc' },
            take: 1,
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    // 格式化商品数据
    const formatProduct = (p: any) => ({
      id: p.id,
      name: p.name,
      image: p.images[0]?.url || null,
      price: p.skus[0]?.price?.toString() || '0',
      salesCount: p.salesCount,
    });

    return success(res, {
      banners,
      categories,
      hotProducts: hotProducts.map(formatProduct),
      newProducts: newProducts.map(formatProduct),
    });
  } catch (e: any) {
    return fail(res, e.message || '获取首页数据失败', 500);
  }
});

// 获取轮播图配置
async function getBanners() {
  try {
    const config = await prisma.systemConfig.findUnique({
      where: { key: 'client_banners' },
    });
    if (config?.value) {
      return JSON.parse(config.value);
    }
  } catch {
    // ignore parse error
  }
  // 默认空数组
  return [];
}

export default router;
