import { Router, Request, Response } from 'express';
import { PrismaClient, EnterpriseStatus, Prisma } from '@prisma/client';
import { authenticate } from '../middlewares/auth.js';
import { success, fail, paginated } from '../utils/response.js';
import { qs, qn } from '../utils/query.js';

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
    const { name, licenseNo, contact, phone, address, status } = req.body;
    const enterprise = await prisma.enterprise.update({
      where: { id: req.params.id },
      data: { name, licenseNo, contact, phone, address, status },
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
    const enterprise = await prisma.enterprise.update({
      where: { id: req.params.id },
      data: { status: action === 'approve' ? 'APPROVED' : 'REJECTED' },
    });
    success(res, enterprise, action === 'approve' ? '审核通过' : '已拒绝');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
