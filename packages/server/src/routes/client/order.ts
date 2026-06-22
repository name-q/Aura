import { Router, Request, Response } from 'express';
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";
import { PrismaClient, OrderStatus, Prisma } from '@prisma/client';
import { z } from 'zod';
import { clientAuth } from '../../middlewares/clientAuth.js';
import { enterpriseCheck } from '../../middlewares/enterpriseCheck.js';
import { success, fail, paginated } from '../../utils/response.js';
import { qs, qn } from '../../utils/query.js';
import { NotificationService } from '../../services/notification.service.js';
import { emitOrderEvent } from '../../services/order-event.service.js';
import { getOssConfig, uploadToOss } from '../../services/oss.service.js';
import { fixOriginalname } from '../../utils/filename.js';

const router = Router();
const prisma = new PrismaClient();

router.use(clientAuth);

// ==================== Schemas ====================

const createOrderSchema = z.object({
  addressId: z.string().min(1, '收货地址不能为空'),
  cartItemIds: z.array(z.string()).min(1, '请选择要结算的商品'),
  remark: z.string().optional(),
  paymentMethod: z.enum(['balance', 'bank_transfer']).optional().default('balance'),
});

const refundSchema = z.object({
  reason: z.string().min(1, '退款原因不能为空'),
  amount: z.number().positive('退款金额必须大于 0').optional(),
});

// ==================== Helpers ====================

function generateOrderNo(): string {
  const now = new Date();
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  const dateStr =
    now.getFullYear().toString() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds());
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ORD${dateStr}${rand}`;
}

// ==================== Routes ====================

// POST /api/client/orders - 创建订单（从购物车结算）
router.post('/', enterpriseCheck, async (req: Request, res: Response) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { addressId, cartItemIds, remark, paymentMethod } = parsed.data;
    const userId = req.client!.userId;
    const enterpriseId = req.client!.enterpriseId;

    const order = await prisma.$transaction(async (tx) => {
      // 1. 校验地址存在且属于当前用户
      const address = await tx.address.findUnique({ where: { id: addressId } });
      if (!address || address.userId !== userId) {
        throw new Error('收货地址不存在');
      }

      // 2. 获取购物车项（校验属于当前用户），包含商品图片用于 fallback
      const cartItems = await tx.cart.findMany({
        where: { id: { in: cartItemIds }, userId },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              status: true,
              unit: true,
              minOrder: true,
              images: { where: { type: 'MAIN' }, orderBy: { sort: 'asc' }, take: 1 },
            },
          },
          sku: true,
        },
      });

      if (cartItems.length === 0) {
        throw new Error('购物车项不存在');
      }
      if (cartItems.length !== cartItemIds.length) {
        throw new Error('部分购物车项不存在或不属于当前用户');
      }

      // 3. 校验每个 SKU 库存充足
      for (const item of cartItems) {
        if (item.product.status !== 'ON_SALE') {
          throw new Error(`商品「${item.product.name}」已下架`);
        }
        if (!item.sku.status) {
          throw new Error(`商品「${item.product.name}」规格已失效`);
        }
        if (item.sku.stock < item.quantity) {
          throw new Error(
            `商品「${item.product.name}」库存不足，当前库存 ${item.sku.stock}`
          );
        }
        const effMinOrder = item.sku.minOrder ?? item.product.minOrder;
        const effUnit = item.sku.unit ?? item.product.unit ?? '件';
        if (effMinOrder && item.quantity < effMinOrder) {
          throw new Error(
            `商品「${item.product.name}」最低起订量为 ${effMinOrder} ${effUnit}`
          );
        }
      }

      // 4. 计算总金额
      let totalAmount = new Prisma.Decimal(0);
      for (const item of cartItems) {
        const subtotal = new Prisma.Decimal(item.sku.price.toString()).mul(item.quantity);
        totalAmount = totalAmount.add(subtotal);
      }

      // 5. 根据支付方式处理
      const enterprise = await tx.enterprise.findUnique({
        where: { id: enterpriseId },
      });
      if (!enterprise) {
        throw new Error('企业信息不存在');
      }

      let orderStatus: OrderStatus;
      if (paymentMethod === 'balance') {
        // 余额支付：校验余额并扣减
        if (enterprise.balance.lessThan(totalAmount)) {
          throw new Error('企业余额不足');
        }
        await tx.enterprise.update({
          where: { id: enterpriseId },
          data: { balance: { decrement: totalAmount } },
        });
        orderStatus = 'PENDING_SHIPMENT';
      } else {
        // 银行转账：不扣余额，状态为待付款
        orderStatus = 'PENDING_PAYMENT';
      }

      // 6. 扣减库存
      for (const item of cartItems) {
        await tx.productSku.update({
          where: { id: item.skuId },
          data: { stock: { decrement: item.quantity } },
        });
        // 增加销量
        await tx.product.update({
          where: { id: item.productId },
          data: { salesCount: { increment: item.quantity } },
        });
      }

      // 7. 创建订单 + 订单项
      const addressSnapshot = {
        name: address.name,
        phone: address.phone,
        province: address.province,
        city: address.city,
        district: address.district,
        detail: address.detail,
      };

      const newOrder = await tx.order.create({
        data: {
          orderNo: generateOrderNo(),
          userId,
          enterpriseId,
          totalAmount,
          status: orderStatus,
          paymentMethod,
          paidAt: paymentMethod === 'balance' ? new Date() : null,
          addressSnapshot,
          remark: remark || null,
          items: {
            create: cartItems.map((item) => {
              // 图片优先用 SKU 图片，fallback 到商品主图
              const image = item.sku.image || item.product.images[0]?.url || null;
              return {
                skuId: item.skuId,
                productName: item.product.name,
                specsSnapshot: item.sku.specs as Prisma.JsonObject,
                price: item.sku.price,
                quantity: item.quantity,
                image,
              };
            }),
          },
        },
        include: { items: true },
      });

      // 8. 余额支付时创建余额记录
      if (paymentMethod === 'balance') {
        const balanceAfter = enterprise.balance.sub(totalAmount);
        await tx.balanceRecord.create({
          data: {
            enterpriseId,
            type: 'CONSUME',
            amount: totalAmount,
            balanceAfter,
            remark: `订单 ${newOrder.orderNo} 消费`,
          },
        });
      }

      // 9. 删除已结算的购物车项
      await tx.cart.deleteMany({
        where: { id: { in: cartItemIds } },
      });

      return newOrder;
    });

    // 发送订单创建事件
    emitOrderEvent({
      action: 'CREATED',
      orderId: order.id,
      orderNo: order.orderNo,
      userId,
      enterpriseId,
      totalAmount: order.totalAmount.toString(),
    });

    success(res, order, '下单成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});


// ==================== Voucher Upload ====================

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const voucherUploadDir = path.resolve(__dirname, '../../../uploads');

const voucherLocalStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, voucherUploadDir),
  filename: (_req, file, cb) => {
    const originalname = fixOriginalname(file);
    const ext = path.extname(originalname);
    cb(null, `voucher-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`);
  },
});

const voucherMemoryStorage = multer.memoryStorage();

const voucherFileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowed = /\.(jpg|jpeg|png|pdf)$/i;
  if (allowed.test(path.extname(fixOriginalname(file)))) {
    cb(null, true);
  } else {
    cb(new Error('仅支持 JPG、PNG 或 PDF 格式'));
  }
};

const voucherLimits = { fileSize: 10 * 1024 * 1024 };
const voucherLocalUpload = multer({ storage: voucherLocalStorage, limits: voucherLimits, fileFilter: voucherFileFilter });
const voucherMemoryUpload = multer({ storage: voucherMemoryStorage, limits: voucherLimits, fileFilter: voucherFileFilter });

// POST /api/client/orders/upload-voucher - 上传支付凭证（支持 OSS）
router.post('/upload-voucher', async (req: Request, res: Response) => {
  try {
    const ossConfig = await getOssConfig();
    const upload = ossConfig ? voucherMemoryUpload : voucherLocalUpload;

    upload.single('file')(req, res, async (err) => {
      if (err) {
        return fail(res, err.message, 400);
      }
      if (!req.file) {
        return fail(res, '请上传凭证文件', 400);
      }

      let voucherUrl: string;

      if (ossConfig) {
        // OSS 上传
        const ext = path.extname(fixOriginalname(req.file));
        const filename = `voucher/${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
        voucherUrl = await uploadToOss(ossConfig, filename, req.file.buffer, req.file.mimetype);
      } else {
        // 本地上传
        voucherUrl = `/uploads/${(req.file as any).filename}`;
      }

      const orderId = req.body.orderId;
      const userId = req.client!.userId;

      // 如果提供了 orderId，更新订单的凭证字段
      if (orderId) {
        const order = await prisma.order.findUnique({ where: { id: orderId } });
        if (!order || order.userId !== userId) {
          return fail(res, '订单不存在', 404);
        }
        await prisma.order.update({
          where: { id: orderId },
          data: {
            paymentVoucher: voucherUrl,
            status: 'PENDING_SHIPMENT',
            paidAt: new Date(),
          },
        });

        // 发送凭证上传事件
        emitOrderEvent({
          action: 'VOUCHER_UPLOADED',
          orderId: order.id,
          orderNo: order.orderNo,
          userId: order.userId,
          enterpriseId: order.enterpriseId,
          totalAmount: order.totalAmount.toString(),
        });
      }

      success(res, { url: voucherUrl }, '凭证上传成功');
    });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/client/orders/stats - 订单统计
router.get("/stats", async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;
    const statuses = ["PENDING_PAYMENT", "PENDING_SHIPMENT", "SHIPPED", "COMPLETED", "CANCELLED", "REFUND_REQUESTED", "REFUNDED"];
    const counts: Record<string, number> = {};
    await Promise.all(
      statuses.map(async (s) => {
        counts[s] = await prisma.order.count({ where: { userId, status: s as OrderStatus } });
      })
    );
    success(res, counts);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/client/orders - 我的订单列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const status = qs(req.query.status);

    const where: Prisma.OrderWhereInput = { userId };
    if (status) where.status = status as OrderStatus;

    const [total, list] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: {
          items: {
            include: {
              sku: {
                select: {
                  image: true,
                  unit: true,
                  product: { select: { unit: true, images: { where: { type: 'MAIN' }, orderBy: { sort: 'asc' }, take: 1 } } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    // 批量查询已开票的订单ID
    const orderIds = list.map(o => o.id);
    const invoicedOrders = await prisma.invoiceOrder.findMany({
      where: { orderId: { in: orderIds }, invoice: { status: { not: 'REJECTED' } } },
      select: { orderId: true },
    });
    const invoicedOrderIds = new Set(invoicedOrders.map(io => io.orderId));

    // 批量查询有进行中退款的订单
    const pendingRefunds = await prisma.refund.findMany({
      where: { orderId: { in: orderIds }, status: 'PENDING' },
      select: { orderId: true },
    });
    const pendingRefundOrderIds = new Set(pendingRefunds.map(r => r.orderId));

    // 补全 orderItem 图片：优先 item.image，其次 sku.image，最后 product 主图
    const enrichedList = list.map((order) => ({
      hasInvoice: invoicedOrderIds.has(order.id),
      hasPendingRefund: pendingRefundOrderIds.has(order.id),
      ...order,
      items: order.items.map((item) => {
        const fallbackImage = item.sku?.product?.images?.[0]?.url || null;
        return {
          id: item.id,
          orderId: item.orderId,
          skuId: item.skuId,
          productName: item.productName,
          specsSnapshot: item.specsSnapshot,
          price: item.price,
          quantity: item.quantity,
          image: item.image || item.sku?.image || fallbackImage,
          unit: item.sku?.unit ?? item.sku?.product?.unit ?? '件',
        };
      }),
    }));

    paginated(res, enrichedList, total, page, pageSize);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/client/orders/:id - 订单详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        items: {
          include: {
            sku: {
              select: {
                image: true,
                unit: true,
                product: { select: { unit: true, images: { where: { type: 'MAIN' }, orderBy: { sort: 'asc' }, take: 1 } } },
              },
            },
          },
        },
        shipment: true,
        refunds: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!order || order.userId !== userId) {
      return fail(res, '订单不存在', 404);
    }

    // 补全图片

    // 查询是否已开票
    const invoiceRecord = await prisma.invoiceOrder.findFirst({
      where: { orderId: order.id, invoice: { status: { not: 'REJECTED' } } },
    });
    const hasInvoice = !!invoiceRecord;
    const enrichedOrder = {
      hasInvoice,
      ...order,
      items: order.items.map((item) => {
        const fallbackImage = item.sku?.product?.images?.[0]?.url || null;
        return {
          id: item.id,
          orderId: item.orderId,
          skuId: item.skuId,
          productName: item.productName,
          specsSnapshot: item.specsSnapshot,
          price: item.price,
          quantity: item.quantity,
          image: item.image || item.sku?.image || fallbackImage,
          unit: item.sku?.unit ?? item.sku?.product?.unit ?? '件',
        };
      }),
    };

    success(res, enrichedOrder);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/client/orders/:id/cancel - 取消订单
router.post('/:id/cancel', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });

    if (!order || order.userId !== userId) {
      return fail(res, '订单不存在', 404);
    }
    if (order.status !== 'PENDING_SHIPMENT' && order.status !== 'PENDING_PAYMENT') {
      return fail(res, '当前订单状态不允许取消');
    }

    await prisma.$transaction(async (tx) => {
      // 恢复库存
      for (const item of order.items) {
        const sku = await tx.productSku.update({
          where: { id: item.skuId },
          data: { stock: { increment: item.quantity } },
        });
        await tx.product.update({
          where: { id: sku.productId },
          data: { salesCount: { decrement: item.quantity } },
        });
      }

      // 余额支付时退还余额
      if (order.paymentMethod === 'balance') {
        await tx.enterprise.update({
          where: { id: order.enterpriseId },
          data: { balance: { increment: order.totalAmount } },
        });

        // 创建余额记录
        const enterprise = await tx.enterprise.findUnique({
          where: { id: order.enterpriseId },
        });
        await tx.balanceRecord.create({
          data: {
            enterpriseId: order.enterpriseId,
            type: 'REFUND',
            amount: order.totalAmount,
            balanceAfter: enterprise!.balance,
            remark: `订单 ${order.orderNo} 取消退款`,
          },
        });
      }

      // 更新订单状态
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'CANCELLED' },
      });
    });

    // 发送取消事件
    emitOrderEvent({
      action: 'CANCELLED',
      orderId: order.id,
      orderNo: order.orderNo,
      userId: order.userId,
      enterpriseId: order.enterpriseId,
      totalAmount: order.totalAmount.toString(),
    });

    success(res, null, '订单已取消');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/client/orders/:id/confirm - 确认收货
router.post('/:id/confirm', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
    });

    if (!order || order.userId !== userId) {
      return fail(res, '订单不存在', 404);
    }
    if (order.status !== 'SHIPPED') {
      return fail(res, '当前订单状态不允许确认收货');
    }

    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });

    // 发送确认收货事件
    emitOrderEvent({
      action: 'COMPLETED',
      orderId: order.id,
      orderNo: order.orderNo,
      userId: order.userId,
      enterpriseId: order.enterpriseId,
      totalAmount: order.totalAmount.toString(),
    });

    success(res, null, '已确认收货');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/client/orders/:id/refund - 申请退款
router.post('/:id/refund', async (req: Request, res: Response) => {
  try {
    const parsed = refundSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { reason, amount } = parsed.data;
    const userId = req.client!.userId;

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { user: { select: { realName: true, phone: true } } },
    });

    if (!order || order.userId !== userId) {
      return fail(res, '订单不存在', 404);
    }
    if (order.status !== 'PENDING_SHIPMENT' && order.status !== 'SHIPPED' && order.status !== 'COMPLETED') {
      return fail(res, '当前订单状态不允许申请退款');
    }

    // 已开票的订单不允许退款
    const invoiceRecord = await prisma.invoiceOrder.findFirst({
      where: { orderId: order.id },
      include: { invoice: { select: { status: true } } },
    });
    if (invoiceRecord && invoiceRecord.invoice.status !== 'REJECTED') {
      return fail(res, '该订单已开票，无法申请退款');
    }

    // 退款金额默认为订单总金额，不能超过订单总金额
    const refundAmount = amount
      ? new Prisma.Decimal(amount)
      : order.totalAmount;

    if (refundAmount.greaterThan(order.totalAmount)) {
      return fail(res, '退款金额不能超过订单总金额');
    }


    // 如果已有进行中的退款，不允许重复提交
    const existingPending = await prisma.refund.findFirst({
      where: { orderId: order.id, status: 'PENDING' },
    });
    if (existingPending) {
      return fail(res, '已有退款申请正在处理中');
    }
    // 创建新的退款记录（保留历史）
    await prisma.$transaction([
      prisma.refund.create({
        data: {
          orderId: order.id,
          amount: refundAmount,
          reason,
          previousStatus: order.status,
          status: 'PENDING',
        },
      }),
      prisma.order.update({
        where: { id: order.id },
        data: { status: 'REFUND_REQUESTED' },
      }),
    ]);
    // 发送退款申请事件
    emitOrderEvent({
      action: 'REFUND_REQUESTED',
      orderId: order.id,
      orderNo: order.orderNo,
      userId: order.userId,
      enterpriseId: order.enterpriseId,
      totalAmount: refundAmount.toString(),
      extra: { reason },
    });

    success(res, null, '退款申请已提交');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});


// POST /api/client/orders/:id/refund/cancel - 撤销退款申请
router.post('/:id/refund/cancel', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { refunds: { where: { status: 'PENDING' }, take: 1 } },
    });

    if (!order || order.userId !== userId) {
      return fail(res, '订单不存在', 404);
    }

    const pendingRefund = order.refunds[0];
    if (!pendingRefund) {
      return fail(res, '当前没有可撤销的退款申请');
    }

    // 恢复订单状态并删除退款记录
    await prisma.$transaction([
      prisma.order.update({
        where: { id: order.id },
        data: { status: (pendingRefund.previousStatus || 'PENDING_SHIPMENT') as OrderStatus },
      }),
      prisma.refund.delete({
        where: { id: pendingRefund.id },
      }),
    ]);

    emitOrderEvent({
      action: 'REFUND_CANCELLED',
      orderId: order.id,
      orderNo: order.orderNo,
      userId: order.userId,
      enterpriseId: order.enterpriseId,
    });

    success(res, null, '退款申请已撤销');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});
export default router;
