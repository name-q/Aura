import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';
import { NotificationService } from '../services/notification.service.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// GET /api/inventory - 库存列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 20;
    const keyword = (req.query.keyword as string) || '';
    const lowStock = req.query.lowStock === 'true';

    const where: any = { status: true };
    if (keyword) {
      where.OR = [
        { product: { name: { contains: keyword, mode: 'insensitive' } } },
        { barcode: { contains: keyword } },
      ];
    }

    const skus = await prisma.productSku.findMany({
      where,
      include: {
        product: {
          select: { id: true, name: true, images: { where: { type: 'MAIN' }, take: 1 } },
        },
      },
      orderBy: { productId: 'asc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    const total = await prisma.productSku.count({ where });

    // 获取预警阈值配置
    const thresholdConfig = await prisma.systemConfig.findUnique({ where: { key: 'stockAlertThreshold' } });
    const defaultThreshold = Number(thresholdConfig?.value) || 10;

    const items = skus.map((sku) => ({
      id: sku.id,
      productId: sku.productId,
      productName: sku.product.name,
      productImage: sku.product.images?.[0]?.url || null,
      specs: sku.specs,
      barcode: sku.barcode,
      stock: sku.stock,
      threshold: defaultThreshold,
      isLow: sku.stock <= defaultThreshold,
      price: sku.price,
    }));

    const result = lowStock ? items.filter((i) => i.isLow) : items;
    success(res, { items: result, total: lowStock ? result.length : total, page, pageSize });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/inventory/in - 入库
router.post('/in', async (req: Request, res: Response) => {
  try {
    const { skuId, quantity, remark } = req.body;
    if (!skuId) return fail(res, '请选择 SKU');
    if (!quantity || quantity <= 0) return fail(res, '数量必须大于 0');

    const sku = await prisma.productSku.findUnique({ where: { id: skuId } });
    if (!sku) return fail(res, 'SKU 不存在', 404, 404);

    // 更新库存
    const updated = await prisma.productSku.update({
      where: { id: skuId },
      data: { stock: { increment: quantity } },
    });

    // 记录日志
    await prisma.stockLog.create({
      data: {
        skuId,
        type: 'IN',
        quantity,
        stockAfter: updated.stock,
        remark: remark || '',
        operatorId: (req as any).user?.id || '',
      },
    });

    success(res, { stock: updated.stock }, '入库成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/inventory/out - 出库
router.post('/out', async (req: Request, res: Response) => {
  try {
    const { skuId, quantity, remark } = req.body;
    if (!skuId) return fail(res, '请选择 SKU');
    if (!quantity || quantity <= 0) return fail(res, '数量必须大于 0');

    const sku = await prisma.productSku.findUnique({
      where: { id: skuId },
      include: { product: { select: { name: true } } },
    });
    if (!sku) return fail(res, 'SKU 不存在', 404, 404);
    if (sku.stock < quantity) return fail(res, `库存不足，当前库存 ${sku.stock}`);

    // 更新库存
    const updated = await prisma.productSku.update({
      where: { id: skuId },
      data: { stock: { decrement: quantity } },
    });

    // 记录日志
    await prisma.stockLog.create({
      data: {
        skuId,
        type: 'OUT',
        quantity,
        stockAfter: updated.stock,
        remark: remark || '',
        operatorId: (req as any).user?.id || '',
      },
    });

    // 库存预警检查
    const thresholdConfig = await prisma.systemConfig.findUnique({ where: { key: 'stockAlertThreshold' } });
    const threshold = Number(thresholdConfig?.value) || 10;
    if (updated.stock < threshold) {
      NotificationService.createAdminNotification(
        'INVENTORY',
        '库存不足预警',
        `商品「${sku.product.name}」库存仅剩${updated.stock}件`,
        '/products/inventory',
        skuId
      ).catch(() => {});
    }

    success(res, { stock: updated.stock }, '出库成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/inventory/logs - 出入库记录
router.get('/logs', async (req: Request, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 20;
    const skuId = req.query.skuId as string | undefined;

    const where: any = {};
    if (skuId) where.skuId = skuId;

    const [items, total] = await Promise.all([
      prisma.stockLog.findMany({
        where,
        include: {
          sku: {
            select: {
              specs: true,
              product: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.stockLog.count({ where }),
    ]);

    success(res, { items, total, page, pageSize });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/inventory/threshold - 更新预警阈值
router.put('/threshold', async (req: Request, res: Response) => {
  try {
    const { threshold } = req.body;
    if (threshold === undefined || threshold < 0) return fail(res, '阈值不能为负数');

    await prisma.systemConfig.upsert({
      where: { key: 'stockAlertThreshold' },
      update: { value: String(threshold) },
      create: { key: 'stockAlertThreshold', value: String(threshold), group: 'inventory' },
    });

    success(res, null, '更新成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
