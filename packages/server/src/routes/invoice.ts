import { Router, Request, Response } from 'express';
import { PrismaClient, InvoiceStatus, InvoiceType, Prisma } from '@prisma/client';
import { authenticate } from '../middlewares/auth.js';
import { success, fail, paginated } from '../utils/response.js';
import { qs, qn } from '../utils/query.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// 发票申请列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const status = qs(req.query.status);
    const type = qs(req.query.type);
    const enterpriseId = qs(req.query.enterpriseId);

    const where: Prisma.InvoiceWhereInput = {};
    if (status) where.status = status as InvoiceStatus;
    if (type) where.type = type as InvoiceType;
    if (enterpriseId) where.enterpriseId = enterpriseId;

    const [total, list] = await Promise.all([
      prisma.invoice.count({ where }),
      prisma.invoice.findMany({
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

// 发票详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: { enterprise: { select: { id: true, name: true, licenseNo: true } } },
    });

    if (!invoice) return fail(res, '发票不存在', 404);

    success(res, invoice);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 发票审核 (approve / reject)
router.post('/:id/audit', async (req: Request, res: Response) => {
  try {
    const { action, remark } = req.body;

    if (!action || !['approve', 'reject'].includes(action)) {
      return fail(res, 'action 必须为 approve 或 reject');
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
    });

    if (!invoice) return fail(res, '发票不存在', 404);
    if (invoice.status !== 'PENDING') return fail(res, '该发票申请已处理');

    const newStatus: InvoiceStatus = action === 'approve' ? 'APPROVED' : 'REJECTED';

    const updated = await prisma.invoice.update({
      where: { id: req.params.id },
      data: {
        status: newStatus,
        remark: remark || undefined,
      },
    });

    success(res, updated, action === 'approve' ? '审核通过' : '已拒绝');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 发票开具 (上传发票文件)
router.post('/:id/issue', async (req: Request, res: Response) => {
  try {
    const { fileUrl } = req.body;

    if (!fileUrl) return fail(res, '请上传发票文件');

    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
    });

    if (!invoice) return fail(res, '发票不存在', 404);
    if (invoice.status !== 'APPROVED') {
      return fail(res, '只有审核通过的发票才能开具');
    }

    const updated = await prisma.invoice.update({
      where: { id: req.params.id },
      data: {
        status: 'ISSUED',
        fileUrl,
      },
    });

    success(res, updated, '发票已开具');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
