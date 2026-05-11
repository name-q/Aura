import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// 工作台统计
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    const todayStart = new Date(new Date().setHours(0, 0, 0, 0));

    const [
      productCount,
      orderCount,
      userCount,
      enterpriseCount,
      pendingOrders,
      todayOrders,
      pendingRecharge,
      todaySales,
    ] = await Promise.all([
      prisma.product.count({ where: { status: 'ON_SALE' } }),
      prisma.order.count(),
      prisma.user.count(),
      prisma.enterprise.count({ where: { status: 'APPROVED' } }),
      prisma.order.count({ where: { status: 'PENDING_SHIPMENT' } }),
      prisma.order.count({
        where: { createdAt: { gte: todayStart } },
      }),
      prisma.rechargeApplication.count({ where: { status: 'PENDING' } }),
      prisma.order.aggregate({
        where: { createdAt: { gte: todayStart }, status: { notIn: ['CANCELLED', 'REFUNDED'] } },
        _sum: { totalAmount: true },
      }),
    ]);

    success(res, {
      productCount,
      orderCount,
      userCount,
      enterpriseCount,
      pendingOrders,
      todayOrders,
      pendingRecharge,
      todaySales: Number(todaySales._sum.totalAmount || 0),
    });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 最近订单
router.get('/recent-orders', async (_req: Request, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        enterprise: { select: { name: true } },
        user: { select: { realName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    success(res, orders);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 近7天订单趋势
router.get('/order-trend', async (_req: Request, res: Response) => {
  try {
    const days = 7;
    const result: { date: string; count: number; amount: number }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const start = new Date();
      start.setDate(start.getDate() - i);
      start.setHours(0, 0, 0, 0);

      const end = new Date(start);
      end.setDate(end.getDate() + 1);

      const [count, sales] = await Promise.all([
        prisma.order.count({
          where: { createdAt: { gte: start, lt: end } },
        }),
        prisma.order.aggregate({
          where: {
            createdAt: { gte: start, lt: end },
            status: { notIn: ['CANCELLED', 'REFUNDED'] },
          },
          _sum: { totalAmount: true },
        }),
      ]);

      result.push({
        date: start.toISOString().slice(5, 10), // MM-DD
        count,
        amount: Number(sales._sum.totalAmount || 0),
      });
    }

    success(res, result);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 热销商品 TOP5
router.get('/top-products', async (_req: Request, res: Response) => {
  try {
    const products = await prisma.product.findMany({
      where: { status: 'ON_SALE' },
      select: {
        id: true,
        name: true,
        salesCount: true,
        images: { where: { type: 'MAIN' }, take: 1 },
        skus: { select: { price: true }, take: 1 },
      },
      orderBy: { salesCount: 'desc' },
      take: 5,
    });

    const items = products.map((p) => ({
      id: p.id,
      name: p.name,
      salesCount: p.salesCount,
      image: p.images?.[0]?.url || null,
      price: p.skus?.[0]?.price ? Number(p.skus[0].price) : 0,
    }));

    success(res, items);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
