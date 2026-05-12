import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma, InvoiceStatus } from '@prisma/client';
import { z } from 'zod';
import { clientAuth } from '../../middlewares/clientAuth.js';
import { success, fail, paginated } from '../../utils/response.js';
import { qn, qs } from '../../utils/query.js';

const router = Router();
const prisma = new PrismaClient();

router.use(clientAuth);

// ==================== Schemas ====================

const createInvoiceSchema = z.object({
  orderIds: z.array(z.string()).min(1, '请选择要开票的订单'),
  type: z.enum(['NORMAL', 'SPECIAL'], { errorMap: () => ({ message: '发票类型无效' }) }),
  title: z.string().min(1, '发票抬头不能为空'),
  taxNo: z.string().optional(),
  bankName: z.string().optional(),
  bankAccount: z.string().optional(),
  companyAddr: z.string().optional(),
  companyPhone: z.string().optional(),
  userRemark: z.string().optional(),
});

// ==================== Routes ====================

// GET /api/client/invoices - 发票列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const enterpriseId = req.client!.enterpriseId;
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const status = qs(req.query.status);

    const where: Prisma.InvoiceWhereInput = { enterpriseId };
    if (status) where.status = status as InvoiceStatus;

    const [total, list] = await Promise.all([
      prisma.invoice.count({ where }),
      prisma.invoice.findMany({
        where,
        include: {
          files: true,
          _count: { select: { invoiceOrders: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    paginated(res, list, total, page, pageSize);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});


// GET /api/client/invoices/orders/available - 获取可开票的订单列表
router.get('/orders/available', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;
    const enterpriseId = req.client!.enterpriseId;

    // 获取已开票的订单ID（未拒绝的）
    const existingInvoiceOrders = await prisma.invoiceOrder.findMany({
      where: {
        invoice: {
          enterpriseId,
          status: { not: 'REJECTED' },
        },
      },
      select: { orderId: true },
    });

    const invoicedOrderIds = new Set(existingInvoiceOrders.map((io) => io.orderId));

    // 获取可开票的订单
    const orders = await prisma.order.findMany({
      where: {
        userId,
        status: { in: ['COMPLETED', 'PENDING_SHIPMENT', 'SHIPPED'] },
      },
      include: {
        items: {
          include: {
            sku: { select: { taxRate: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 过滤掉已开票的
    const available = orders
      .filter((o) => !invoicedOrderIds.has(o.id))
      .map((order) => ({
        id: order.id,
        orderNo: order.orderNo,
        totalAmount: order.totalAmount.toString(),
        status: order.status,
        createdAt: order.createdAt,
        items: order.items.map((item) => ({
          productName: item.productName,
          specsSnapshot: item.specsSnapshot,
          price: item.price.toString(),
          quantity: item.quantity,
          taxRate: item.sku?.taxRate ?? 13,
          image: item.image,
        })),
      }));

    success(res, available);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/client/invoices/:id - 发票详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const enterpriseId = req.client!.enterpriseId;

    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: {
        invoiceOrders: { orderBy: { orderNo: 'asc' } },
        logs: { orderBy: { createdAt: 'desc' } },
        files: { orderBy: { uploadedAt: 'desc' } },
      },
    });

    if (!invoice || invoice.enterpriseId !== enterpriseId) {
      return fail(res, '发票不存在', 404);
    }

    success(res, invoice);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/client/invoices - 申请开票
router.post('/', async (req: Request, res: Response) => {
  try {
    const parsed = createInvoiceSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { orderIds, type, title, taxNo, bankName, bankAccount, companyAddr, companyPhone, userRemark } = parsed.data;
    const enterpriseId = req.client!.enterpriseId;
    const userId = req.client!.userId;

    // 专票校验
    if (type === 'SPECIAL') {
      if (!bankName || !bankAccount || !companyAddr || !companyPhone) {
        return fail(res, '专用发票需填写开户银行、银行账号、公司地址和公司电话');
      }
    }

    // 校验订单存在且属于当前用户，且状态允许开票
    const orders = await prisma.order.findMany({
      where: {
        id: { in: orderIds },
        userId,
        status: { in: ['COMPLETED', 'PENDING_SHIPMENT', 'SHIPPED'] },
      },
      include: {
        items: {
          include: {
            sku: { select: { id: true, taxRate: true } },
          },
        },
      },
    });

    if (orders.length === 0) {
      return fail(res, '未找到可开票的订单');
    }

    if (orders.length !== orderIds.length) {
      return fail(res, '部分订单不存在或状态不允许开票');
    }

    // 重复开票校验：同一订单只能关联一张未拒绝的发票
    const existingInvoiceOrders = await prisma.invoiceOrder.findMany({
      where: {
        orderId: { in: orderIds },
        invoice: { status: { not: 'REJECTED' } },
      },
      select: { orderId: true, invoice: { select: { id: true } } },
    });

    if (existingInvoiceOrders.length > 0) {
      const duplicateOrderIds = [...new Set(existingInvoiceOrders.map((io) => io.orderId))];
      return fail(res, `订单已关联未拒绝的发票，不可重复开票`);
    }

    // 计算每个订单的税额和总金额
    let totalAmount = new Prisma.Decimal(0);
    let totalTaxAmount = new Prisma.Decimal(0);

    const invoiceOrdersData: {
      orderId: string;
      orderNo: string;
      amount: Prisma.Decimal;
      taxAmount: Prisma.Decimal;
      itemsSnapshot: any;
    }[] = [];

    for (const order of orders) {
      let orderTaxAmount = new Prisma.Decimal(0);
      const itemsSnapshot: any[] = [];

      for (const item of order.items) {
        const taxRate = item.sku.taxRate;
        // taxAmount = price * qty * taxRate / (100 + taxRate)
        const itemTax = item.price
          .mul(item.quantity)
          .mul(taxRate)
          .div(100 + taxRate);

        orderTaxAmount = orderTaxAmount.add(itemTax);

        itemsSnapshot.push({
          productName: item.productName,
          specs: item.specsSnapshot,
          price: item.price.toString(),
          quantity: item.quantity,
          taxRate,
          taxAmount: itemTax.toFixed(2),
          image: item.image,
        });
      }

      totalAmount = totalAmount.add(order.totalAmount);
      totalTaxAmount = totalTaxAmount.add(orderTaxAmount);

      invoiceOrdersData.push({
        orderId: order.id,
        orderNo: order.orderNo,
        amount: order.totalAmount,
        taxAmount: new Prisma.Decimal(orderTaxAmount.toFixed(2)),
        itemsSnapshot,
      });
    }

    // 获取用户信息用于日志
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { username: true, realName: true, phone: true },
    });
    const operatorName = user?.realName || user?.phone || user?.username || userId;

    // 创建发票 + InvoiceOrder + InvoiceLog
    const invoice = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.create({
        data: {
          enterpriseId,
          orderIds: orderIds as any,
          amount: totalAmount,
          taxAmount: new Prisma.Decimal(totalTaxAmount.toFixed(2)),
          type,
          title,
          taxNo: taxNo || null,
          bankName: bankName || null,
          bankAccount: bankAccount || null,
          companyAddr: companyAddr || null,
          companyPhone: companyPhone || null,
          userRemark: userRemark || null,
          status: 'PENDING',
        },
      });

      // 创建 InvoiceOrder 关联
      await tx.invoiceOrder.createMany({
        data: invoiceOrdersData.map((item) => ({
          invoiceId: inv.id,
          orderId: item.orderId,
          orderNo: item.orderNo,
          amount: item.amount,
          taxAmount: item.taxAmount,
          itemsSnapshot: item.itemsSnapshot,
        })),
      });

      // 写入操作日志
      await tx.invoiceLog.create({
        data: {
          invoiceId: inv.id,
          action: 'CREATED',
          operatorId: userId,
          operatorName,
          content: {
            orderIds,
            type,
            title,
            amount: totalAmount.toString(),
            taxAmount: totalTaxAmount.toFixed(2),
          },
        },
      });

      return inv;
    });

    success(res, invoice, '开票申请已提交');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
