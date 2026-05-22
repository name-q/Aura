import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { success, fail } from '../../utils/response.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/client/shipping-carriers — C 端获取启用的物流公司列表
router.get('/', async (_req: Request, res: Response) => {
  try {
    const list = await prisma.shippingCarrier.findMany({
      where: { enabled: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, trackingUrl: true },
    });
    success(res, list);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
