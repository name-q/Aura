import { Router, Request, Response } from 'express';
import { PrismaClient, OrderStatus, Prisma } from '@prisma/client';
import { authenticate } from '../middlewares/auth.js';
import { success, fail, paginated } from '../utils/response.js';
import { qs, qn } from '../utils/query.js';
import { NotificationService } from '../services/notification.service.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// 订单列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const status = qs(req.query.status);
    const keyword = qs(req.query.keyword);
    const enterpriseId = qs(req.query.enterpriseId);

    const where: Prisma.OrderWhereInput = {};
    if (status) where.status = status as OrderStatus;
    if (enterpriseId) where.enterpriseId = enterpriseId;
    if (keyword) {
      where.OR = [
        { orderNo: { contains: keyword } },
        { enterprise: { name: { contains: keyword, mode: 'insensitive' } } },
      ];
    }

    const [total, list] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: {
          enterprise: { select: { id: true, name: true } },
          user: { select: { id: true, realName: true, username: true } },
          items: true,
          shipment: true,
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

// 订单详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        enterprise: true,
        user: { select: { id: true, realName: true, username: true, phone: true } },
        items: true,
        shipment: true,
        refund: true,
      },
    });
    if (!order) return fail(res, '订单不存在', 404);
    success(res, order);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 发货
router.post('/:id/ship', async (req: Request, res: Response) => {
  try {
    const { company, trackingNo } = req.body;
    const order = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!order) return fail(res, '订单不存在', 404);
    if (order.status !== 'PENDING_SHIPMENT') return fail(res, '订单状态不允许发货');

    await prisma.$transaction([
      prisma.order.update({
        where: { id: req.params.id },
        data: { status: 'SHIPPED', shippedAt: new Date() },
      }),
      prisma.shipment.create({
        data: { orderId: req.params.id, company, trackingNo },
      }),
    ]);

    // 通知：订单发货
    NotificationService.createUserNotification(
      order.userId,
      'ORDER',
      '您的订单已发货',
      `订单${order.orderNo}已发货，请注意查收`,
      '/account/orders',
      order.id
    ).catch(() => {});

    success(res, null, '发货成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 处理退款
router.post('/:id/refund', async (req: Request, res: Response) => {
  try {
    const { action, remark } = req.body;
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { refund: true, enterprise: true },
    });
    if (!order) return fail(res, '订单不存在', 404);
    if (order.status !== 'REFUND_REQUESTED') return fail(res, '订单状态不允许退款操作');

    if (action === 'approve') {
      const newBalance = Number(order.enterprise.balance) + Number(order.totalAmount);
      await prisma.$transaction([
        prisma.order.update({
          where: { id: req.params.id },
          data: { status: 'REFUNDED' },
        }),
        prisma.refund.update({
          where: { orderId: req.params.id },
          data: { status: 'APPROVED', remark },
        }),
        prisma.enterprise.update({
          where: { id: order.enterpriseId },
          data: { balance: { increment: order.totalAmount } },
        }),
        prisma.balanceRecord.create({
          data: {
            enterpriseId: order.enterpriseId,
            type: 'REFUND',
            amount: order.totalAmount,
            balanceAfter: newBalance,
            remark: `订单 ${order.orderNo} 退款`,
          },
        }),
      ]);
    } else {
      await prisma.$transaction([
        prisma.order.update({
          where: { id: req.params.id },
          data: { status: (order.refund?.previousStatus || 'PENDING_SHIPMENT') as OrderStatus },
        }),
        prisma.refund.update({
          where: { orderId: req.params.id },
          data: { status: 'REJECTED', remark },
        }),
      ]);
    }

    // 通知：退款处理完成
    NotificationService.createUserNotification(
      order.userId,
      'REFUND',
      '退款已处理',
      action === 'approve'
        ? `您的订单${order.orderNo}退款已通过`
        : `您的订单${order.orderNo}退款申请被拒绝`,
      '/account/orders',
      order.id
    ).catch(() => {});

    success(res, null, action === 'approve' ? '退款成功' : '已拒绝退款');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;

// 银行转账凭证审核
router.post('/:id/verify-payment', async (req: Request, res: Response) => {
  try {
    const { action, remark } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return fail(res, 'action 必须为 approve 或 reject');
    }

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { enterprise: true },
    });
    if (!order) return fail(res, '订单不存在', 404);
    if (order.status !== 'PENDING_PAYMENT') return fail(res, '订单状态不允许此操作');
    if (!order.paymentVoucher) return fail(res, '该订单未上传转账凭证');

    if (action === 'approve') {
      await prisma.order.update({
        where: { id: req.params.id },
        data: { status: 'PENDING_SHIPMENT', paidAt: new Date() },
      });

      NotificationService.createUserNotification(
        order.userId,
        'ORDER',
        '转账审核通过',
        `您的订单${order.orderNo}转账凭证已审核通过，商家将尽快发货`,
        '/account/orders',
        order.id
      ).catch(() => {});
    } else {
      await prisma.order.update({
        where: { id: req.params.id },
        data: { paymentVoucher: null },
      });

      NotificationService.createUserNotification(
        order.userId,
        'ORDER',
        '转账凭证被驳回',
        `您的订单${order.orderNo}转账凭证审核未通过${remark ? '，原因：' + remark : ''}，请重新上传`,
        '/account/orders',
        order.id
      ).catch(() => {});
    }

    success(res, null, action === 'approve' ? '审核通过' : '已驳回');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});
