import { Router, Request, Response } from 'express';
import { PrismaClient, RechargeStatus, BalanceType, Prisma } from '@prisma/client';
import { authenticate } from '../middlewares/auth.js';
import { success, fail, paginated } from '../utils/response.js';
import { qs, qn } from '../utils/query.js';
import { NotificationService } from '../services/notification.service.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// 充值申请列表
router.get('/recharge', async (req: Request, res: Response) => {
  try {
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const status = qs(req.query.status);
    const enterpriseId = qs(req.query.enterpriseId);

    const where: Prisma.RechargeApplicationWhereInput = {};
    if (status) where.status = status as RechargeStatus;
    if (enterpriseId) where.enterpriseId = enterpriseId;

    const [total, list] = await Promise.all([
      prisma.rechargeApplication.count({ where }),
      prisma.rechargeApplication.findMany({
        where,
        include: { enterprise: { select: { id: true, name: true, balance: true } } },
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

// 审核充值
router.post('/recharge/:id/audit', async (req: Request, res: Response) => {
  try {
    const { action, remark } = req.body;
    const application = await prisma.rechargeApplication.findUnique({
      where: { id: req.params.id },
      include: { enterprise: { include: { users: { select: { id: true }, take: 1 } } } },
    });
    if (!application) return fail(res, '申请不存在', 404);
    if (application.status !== 'PENDING') return fail(res, '该申请已处理');

    if (action === 'approve') {
      const newBalance = Number(application.enterprise.balance) + Number(application.amount);
      await prisma.$transaction([
        prisma.rechargeApplication.update({
          where: { id: req.params.id },
          data: { status: 'APPROVED', reviewedBy: req.user!.userId, reviewedAt: new Date(), remark },
        }),
        prisma.enterprise.update({
          where: { id: application.enterpriseId },
          data: { balance: { increment: application.amount } },
        }),
        prisma.balanceRecord.create({
          data: {
            enterpriseId: application.enterpriseId,
            type: 'RECHARGE',
            amount: application.amount,
            balanceAfter: newBalance,
            remark: remark || '充值审核通过',
          },
        }),
      ]);

      // 通知：充值审核通过
      const userId = application.enterprise.users[0]?.id;
      if (userId) {
        NotificationService.createUserNotification(
          userId,
          'RECHARGE',
          '充值已到账',
          `您的充值¥${application.amount}已到账`,
          '/account/recharge-records',
          application.id
        ).catch(() => {});
      }
    } else {
      await prisma.rechargeApplication.update({
        where: { id: req.params.id },
        data: { status: 'REJECTED', reviewedBy: req.user!.userId, reviewedAt: new Date(), remark },
      });

      // 通知：充值审核拒绝
      const userId = application.enterprise.users[0]?.id;
      if (userId) {
        NotificationService.createUserNotification(
          userId,
          'RECHARGE',
          '充值被拒绝',
          `您的充值¥${application.amount}申请被拒绝`,
          '/account/recharge-records',
          application.id
        ).catch(() => {});
      }
    }

    success(res, null, action === 'approve' ? '充值审核通过' : '已拒绝');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 余额流水
router.get('/balance-records', async (req: Request, res: Response) => {
  try {
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const enterpriseId = qs(req.query.enterpriseId);
    const type = qs(req.query.type);

    const where: Prisma.BalanceRecordWhereInput = {};
    if (enterpriseId) where.enterpriseId = enterpriseId;
    if (type) where.type = type as BalanceType;

    const [total, list] = await Promise.all([
      prisma.balanceRecord.count({ where }),
      prisma.balanceRecord.findMany({
        where,
        include: { enterprise: { select: { id: true, name: true } } },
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

export default router;
