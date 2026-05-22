import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { authenticate, authorize } from '../middlewares/auth.js';
import { success, fail, paginated } from '../utils/response.js';
import { qs, qn } from '../utils/query.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// GET /api/shipping-carriers — 列表（Admin 用，含分页）
router.get('/', authorize('system:config'), async (req: Request, res: Response) => {
  try {
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const keyword = qs(req.query.keyword);

    const where: Prisma.ShippingCarrierWhereInput = {};
    if (keyword) {
      where.name = { contains: keyword, mode: 'insensitive' };
    }

    const [list, total] = await Promise.all([
      prisma.shippingCarrier.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.shippingCarrier.count({ where }),
    ]);

    paginated(res, list, total, page, pageSize);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/shipping-carriers/enabled — 获取启用的物流公司列表
router.get('/enabled', authorize('system:config', 'order:ship', 'order:view'), async (_req: Request, res: Response) => {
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

// POST /api/shipping-carriers — 新增
router.post('/', authorize('system:config'), async (req: Request, res: Response) => {
  try {
    const { name, trackingUrl, enabled } = req.body;
    if (!name?.trim()) return fail(res, '物流公司名称不能为空');

    const carrier = await prisma.shippingCarrier.create({
      data: {
        name: name.trim(),
        trackingUrl: trackingUrl?.trim() || null,
        enabled: enabled !== false,
      },
    });
    success(res, carrier, '创建成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/shipping-carriers/:id — 编辑
router.put('/:id', authorize('system:config'), async (req: Request, res: Response) => {
  try {
    const { name, trackingUrl, enabled } = req.body;
    const existing = await prisma.shippingCarrier.findUnique({ where: { id: req.params.id } });
    if (!existing) return fail(res, '物流公司不存在', 404);

    const carrier = await prisma.shippingCarrier.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(trackingUrl !== undefined && { trackingUrl: trackingUrl?.trim() || null }),
        ...(enabled !== undefined && { enabled }),
      },
    });
    success(res, carrier, '更新成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// DELETE /api/shipping-carriers/:id — 删除
router.delete('/:id', authorize('system:config'), async (req: Request, res: Response) => {
  try {
    const existing = await prisma.shippingCarrier.findUnique({ where: { id: req.params.id } });
    if (!existing) return fail(res, '物流公司不存在', 404);

    await prisma.shippingCarrier.delete({ where: { id: req.params.id } });
    success(res, null, '删除成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
