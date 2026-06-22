import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { clientAuth } from '../../middlewares/clientAuth.js';
import { enterpriseCheck } from '../../middlewares/enterpriseCheck.js';
import { success, fail } from '../../utils/response.js';

const router = Router();
const prisma = new PrismaClient();

router.use(clientAuth);

// ==================== Schemas ====================

const addToCartSchema = z.object({
  productId: z.string().min(1, 'productId 不能为空'),
  skuId: z.string().min(1, 'skuId 不能为空'),
  quantity: z.number().int().min(1, '数量至少为 1'),
});

const updateQuantitySchema = z.object({
  quantity: z.number().int().min(1, '数量至少为 1'),
});

// ==================== Routes ====================

// GET /api/client/cart - 获取购物车列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const items = await prisma.cart.findMany({
      where: { userId },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            status: true,
            unit: true,
            minOrder: true,
            images: {
              where: { type: 'MAIN' },
              select: { url: true },
              take: 1,
            },
          },
        },
        sku: {
          select: {
            id: true,
            specs: true,
            price: true,
            stock: true,
            image: true,
            status: true,
            unit: true,
            minOrder: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const list = items.map((item) => ({
      id: item.id,
      productId: item.productId,
      skuId: item.skuId,
      quantity: item.quantity,
      product: {
        id: item.product.id,
        name: item.product.name,
        status: item.product.status,
        image: item.product.images[0]?.url || item.sku.image || '',
        unit: item.sku.unit ?? item.product.unit ?? '件',
        minOrder: item.sku.minOrder ?? item.product.minOrder ?? 1,
      },
      sku: {
        id: item.sku.id,
        specs: item.sku.specs,
        price: item.sku.price.toString(),
        stock: item.sku.stock,
        status: item.sku.status,
      },
      subtotal: (Number(item.sku.price) * item.quantity).toFixed(2),
    }));

    success(res, list);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/client/cart - 添加商品到购物车（需要企业审核通过）
router.post('/', enterpriseCheck, async (req: Request, res: Response) => {
  try {
    const parsed = addToCartSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { productId, skuId, quantity } = parsed.data;
    const userId = req.client!.userId;

    // 校验商品是否存在且在售
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product || product.status !== 'ON_SALE') {
      return fail(res, '商品不存在或已下架');
    }

    // 校验 SKU 是否存在且属于该商品
    const sku = await prisma.productSku.findUnique({
      where: { id: skuId },
    });
    if (!sku || sku.productId !== productId || !sku.status) {
      return fail(res, 'SKU 不存在或已失效');
    }

    // 校验起订量（SKU级优先，否则继承商品级）
    const effectiveMinOrder = (sku as any).minOrder ?? product.minOrder;
    const effectiveUnit = (sku as any).unit ?? product.unit ?? '件';
    if (effectiveMinOrder && quantity < effectiveMinOrder) {
      return fail(res, `该商品最低起订量为 ${effectiveMinOrder} ${effectiveUnit}`);
    }

    // 检查库存
    if (sku.stock < quantity) {
      return fail(res, '库存不足');
    }

    // 如果同一 SKU 已在购物车中，累加数量
    const existing = await prisma.cart.findUnique({
      where: { userId_skuId: { userId, skuId } },
    });

    let cartItem;
    if (existing) {
      const newQuantity = existing.quantity + quantity;
      if (sku.stock < newQuantity) {
        return fail(res, `库存不足，当前购物车已有 ${existing.quantity} 件`);
      }
      cartItem = await prisma.cart.update({
        where: { id: existing.id },
        data: { quantity: newQuantity },
      });
    } else {
      cartItem = await prisma.cart.create({
        data: { userId, productId, skuId, quantity },
      });
    }

    success(res, cartItem, '已添加到购物车');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// DELETE /clear 需要放在 /:id 前面，避免被 /:id 匹配
// DELETE /api/client/cart/clear - 清空购物车
router.delete('/clear', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    await prisma.cart.deleteMany({ where: { userId } });

    success(res, null, '购物车已清空');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/client/cart/check - 校验库存（结算前调用）
router.post('/check', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const items = await prisma.cart.findMany({
      where: { userId },
      include: {
        product: { select: { id: true, name: true, status: true } },
        sku: { select: { id: true, specs: true, stock: true, status: true } },
      },
    });

    if (items.length === 0) {
      return fail(res, '购物车为空');
    }

    const insufficient: Array<{
      id: string;
      productName: string;
      specs: unknown;
      requested: number;
      available: number;
      reason: string;
    }> = [];

    for (const item of items) {
      if (item.product.status !== 'ON_SALE') {
        insufficient.push({
          id: item.id,
          productName: item.product.name,
          specs: item.sku.specs,
          requested: item.quantity,
          available: 0,
          reason: '商品已下架',
        });
      } else if (!item.sku.status) {
        insufficient.push({
          id: item.id,
          productName: item.product.name,
          specs: item.sku.specs,
          requested: item.quantity,
          available: 0,
          reason: 'SKU 已失效',
        });
      } else if (item.sku.stock < item.quantity) {
        insufficient.push({
          id: item.id,
          productName: item.product.name,
          specs: item.sku.specs,
          requested: item.quantity,
          available: item.sku.stock,
          reason: '库存不足',
        });
      }
    }

    success(res, {
      valid: insufficient.length === 0,
      insufficient,
      totalItems: items.length,
    });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/client/cart/:id - 更新数量
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const parsed = updateQuantitySchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { quantity } = parsed.data;
    const userId = req.client!.userId;

    const cartItem = await prisma.cart.findUnique({
      where: { id: req.params.id },
      include: { sku: { select: { stock: true } } },
    });

    if (!cartItem || cartItem.userId !== userId) {
      return fail(res, '购物车项不存在', 404);
    }

    if (cartItem.sku.stock < quantity) {
      return fail(res, `库存不足，当前库存 ${cartItem.sku.stock}`);
    }

    const updated = await prisma.cart.update({
      where: { id: req.params.id },
      data: { quantity },
    });

    success(res, updated);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// DELETE /api/client/cart/:id - 删除单项
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const cartItem = await prisma.cart.findUnique({
      where: { id: req.params.id },
    });

    if (!cartItem || cartItem.userId !== userId) {
      return fail(res, '购物车项不存在', 404);
    }

    await prisma.cart.delete({ where: { id: req.params.id } });

    success(res, null, '已删除');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
