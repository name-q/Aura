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
    const [
      productCount,
      orderCount,
      enterpriseCount,
      pendingOrders,
      todayOrders,
      pendingRecharge,
    ] = await Promise.all([
      prisma.product.count({ where: { status: 'ON_SALE' } }),
      prisma.order.count(),
      prisma.enterprise.count({ where: { status: 'APPROVED' } }),
      prisma.order.count({ where: { status: 'PENDING_SHIPMENT' } }),
      prisma.order.count({
        where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
      }),
      prisma.rechargeApplication.count({ where: { status: 'PENDING' } }),
    ]);

    success(res, {
      productCount,
      orderCount,
      enterpriseCount,
      pendingOrders,
      todayOrders,
      pendingRecharge,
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

export default router;
