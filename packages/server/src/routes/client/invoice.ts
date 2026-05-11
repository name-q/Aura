import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { z } from 'zod';
import { clientAuth } from '../../middlewares/clientAuth.js';
import { success, fail, paginated } from '../../utils/response.js';
import { qn } from '../../utils/query.js';

const router = Router();
const prisma = new PrismaClient();

router.use(clientAuth);

// ==================== Schemas ====================

const createInvoiceSchema = z.object({
  orderIds: z.array(z.string()).min(1, '请选择要开票的订单'),
  type: z.enum(['NORMAL', 'SPECIAL'], { errorMap: () => ({ message: '发票类型无效' }) }),
  title: z.string().min(1, '发票抬头不能为空'),
  taxNo: z.string().optional(),
});

// ==================== Routes ====================

// GET /api/client/invoices - 发票列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const enterpriseId = req.client!.enterpriseId;
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);

    const where: Prisma.InvoiceWhereInput = { enterpriseId };

    const [total, list] = await Promise.all([
      prisma.invoice.count({ where }),
      prisma.invoice.findMany({
        where,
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

// GET /api/client/invoices/:id - 发票详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const enterpriseId = req.client!.enterpriseId;

    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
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

    const { orderIds, type, title, taxNo } = parsed.data;
    const enterpriseId = req.client!.enterpriseId;
    const userId = req.client!.userId;

    // 校验订单存在且属于当前用户，且状态为已完成
    const orders = await prisma.order.findMany({
      where: {
        id: { in: orderIds },
        userId,
        status: { in: ['COMPLETED', 'PENDING_SHIPMENT', 'SHIPPED'] },
      },
    });

    if (orders.length === 0) {
      return fail(res, '未找到可开票的订单');
    }

    if (orders.length !== orderIds.length) {
      return fail(res, '部分订单不存在或状态不允许开票');
    }

    // 计算开票总金额
    let totalAmount = new Prisma.Decimal(0);
    for (const order of orders) {
      totalAmount = totalAmount.add(order.totalAmount);
    }

    const invoice = await prisma.invoice.create({
      data: {
        enterpriseId,
        orderIds: orderIds as any,
        amount: totalAmount,
        type,
        title,
        taxNo: taxNo || null,
        status: 'PENDING',
      },
    });

    success(res, invoice, '开票申请已提交');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
