import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { z } from 'zod';
import { clientAuth } from '../../middlewares/clientAuth.js';
import { success, fail, paginated } from '../../utils/response.js';
import { NotificationService } from '../../services/notification.service.js';
import { qn, qs } from '../../utils/query.js';

const router = Router();
const prisma = new PrismaClient();

router.use(clientAuth);

// ==================== Schemas ====================

const rechargeSchema = z.object({
  amount: z.number().positive('充值金额必须大于 0'),
  proofImage: z.string().optional(),
  remark: z.string().optional(),
});

// ==================== Routes ====================

// GET /api/client/balance - 获取余额信息
router.get('/', async (req: Request, res: Response) => {
  try {
    const enterpriseId = req.client!.enterpriseId;
    if (!enterpriseId) {
      return fail(res, '请先完善企业信息', 400);
    }

    const enterprise = await prisma.enterprise.findUnique({
      where: { id: enterpriseId },
      select: { balance: true, name: true },
    });

    if (!enterprise) {
      return fail(res, '企业信息不存在', 404);
    }

    success(res, {
      balance: enterprise.balance.toString(),
      enterpriseName: enterprise.name,
    });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/client/balance/records - 余额记录
router.get('/records', async (req: Request, res: Response) => {
  try {
    const enterpriseId = req.client!.enterpriseId;
    if (!enterpriseId) {
      return fail(res, '请先完善企业信息', 400);
    }

    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const type = qs(req.query.type);

    const where: Prisma.BalanceRecordWhereInput = { enterpriseId };
    if (type) {
      where.type = type as any;
    }

    const [total, list] = await Promise.all([
      prisma.balanceRecord.count({ where }),
      prisma.balanceRecord.findMany({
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

// POST /api/client/balance/recharge - 申请充值
router.post('/recharge', async (req: Request, res: Response) => {
  try {
    const parsed = rechargeSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { amount, proofImage, remark } = parsed.data;
    const enterpriseId = req.client!.enterpriseId;

    if (!enterpriseId) {
      return fail(res, '请先完善企业信息', 400);
    }

    const application = await prisma.rechargeApplication.create({
      data: {
        enterpriseId,
        amount: new Prisma.Decimal(amount),
        proofImage: proofImage || null,
        remark: remark || null,
        status: 'PENDING',
      },
    });

    // 通知：充值申请
    const enterprise = await prisma.enterprise.findUnique({ where: { id: enterpriseId }, select: { name: true } });
    NotificationService.createAdminNotification(
      'RECHARGE',
      '新充值申请',
      `企业「${enterprise?.name || '未知'}」申请充值¥${amount}`,
      '/finance/recharge',
      application.id
    ).catch(() => {});
    success(res, application, '充值申请已提交，等待审核');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/client/balance/recharge-records - 充值记录
router.get('/recharge-records', async (req: Request, res: Response) => {
  try {
    const enterpriseId = req.client!.enterpriseId;
    if (!enterpriseId) {
      return fail(res, '请先完善企业信息', 400);
    }

    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const status = qs(req.query.status);

    const where: Prisma.RechargeApplicationWhereInput = { enterpriseId };
    if (status) {
      where.status = status as any;
    }

    const [total, list] = await Promise.all([
      prisma.rechargeApplication.count({ where }),
      prisma.rechargeApplication.findMany({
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

export default router;
