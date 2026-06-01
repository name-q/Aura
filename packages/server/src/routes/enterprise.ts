import { Router, Request, Response } from 'express';
import { PrismaClient, EnterpriseStatus, Prisma } from '@prisma/client';
import { authenticate } from '../middlewares/auth.js';
import { success, fail, paginated } from '../utils/response.js';
import { qs, qn } from '../utils/query.js';
import { NotificationService } from '../services/notification.service.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// 企业列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const status = qs(req.query.status);
    const keyword = qs(req.query.keyword);

    const where: Prisma.EnterpriseWhereInput = {};
    if (status) where.status = status as EnterpriseStatus;
    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { contact: { contains: keyword, mode: 'insensitive' } },
        { licenseNo: { contains: keyword } },
      ];
    }

    const [total, list] = await Promise.all([
      prisma.enterprise.count({ where }),
      prisma.enterprise.findMany({
        where,
        include: { _count: { select: { users: true, orders: true } } },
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

// 企业详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const enterprise = await prisma.enterprise.findUnique({
      where: { id: req.params.id },
      include: {
        users: { select: { id: true, username: true, realName: true, phone: true, status: true } },
        _count: { select: { orders: true } },
      },
    });
    if (!enterprise) return fail(res, '企业不存在', 404);
    success(res, enterprise);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 创建企业
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, licenseNo, contact, phone, address } = req.body;
    const enterprise = await prisma.enterprise.create({
      data: { name, licenseNo, contact, phone, address },
    });
    success(res, enterprise, '创建成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 更新企业
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { name, licenseNo, contact, phone, address, status, licenseImage } = req.body;
    // licenseImage: null/空字符串清除，有效URL更新
    const licenseImageValue = licenseImage === null || licenseImage === '' ? null : licenseImage;
    const enterprise = await prisma.enterprise.update({
      where: { id: req.params.id },
      data: { name, licenseNo, contact, phone, address, status, licenseImage: licenseImageValue },
    });
    success(res, enterprise, '更新成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 审核企业
router.post('/:id/audit', async (req: Request, res: Response) => {
  try {
    const { action } = req.body;
    const enterprise = await prisma.enterprise.findUnique({
      where: { id: req.params.id },
      include: { users: { select: { id: true }, take: 1 } },
    });
    if (!enterprise) return fail(res, '企业不存在', 404);

    await prisma.enterprise.update({
      where: { id: req.params.id },
      data: { status: action === 'approve' ? 'APPROVED' : 'REJECTED' },
    });

    // 通知：企业审核结果
    const userId = enterprise.users[0]?.id;
    if (userId) {
      if (action === 'approve') {
        NotificationService.createUserNotification(
          userId,
          'ENTERPRISE',
          '企业认证通过',
          `您的企业「${enterprise.name}」已通过认证`,
          '/account/company',
          enterprise.id
        ).catch(() => {});
      } else {
        NotificationService.createUserNotification(
          userId,
          'ENTERPRISE',
          '企业认证被拒绝',
          `您的企业「${enterprise.name}」认证未通过`,
          '/account/company',
          enterprise.id
        ).catch(() => {});
      }
    }

    success(res, null, action === 'approve' ? '审核通过' : '已拒绝');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
