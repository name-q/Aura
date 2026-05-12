import { Router, Request, Response } from 'express';
import { PrismaClient, InvoiceStatus, InvoiceType, Prisma } from '@prisma/client';
import { z } from 'zod';
import { authenticate, authorize } from '../middlewares/auth.js';
import { success, fail, paginated } from '../utils/response.js';
import { qs, qn } from '../utils/query.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// ==================== 发票列表 ====================
router.get('/', authorize('invoice:view'), async (req: Request, res: Response) => {
  try {
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const status = qs(req.query.status);
    const type = qs(req.query.type);
    const enterpriseId = qs(req.query.enterpriseId);
    const keyword = qs(req.query.keyword);

    const where: Prisma.InvoiceWhereInput = {};
    if (status) where.status = status as InvoiceStatus;
    if (type) where.type = type as InvoiceType;
    if (enterpriseId) where.enterpriseId = enterpriseId;
    if (keyword) {
      where.OR = [
        { title: { contains: keyword, mode: 'insensitive' } },
        { taxNo: { contains: keyword, mode: 'insensitive' } },
        { enterprise: { name: { contains: keyword, mode: 'insensitive' } } },
      ];
    }

    const [total, list] = await Promise.all([
      prisma.invoice.count({ where }),
      prisma.invoice.findMany({
        where,
        include: {
          enterprise: { select: { id: true, name: true } },
          files: true,
          _count: { select: { invoiceOrders: true, logs: true } },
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

// ==================== 发票详情 ====================
router.get('/:id', authorize('invoice:view'), async (req: Request, res: Response) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: {
        enterprise: { select: { id: true, name: true, licenseNo: true } },
        invoiceOrders: { orderBy: { orderNo: 'asc' } },
        logs: { orderBy: { createdAt: 'desc' } },
        files: { orderBy: { uploadedAt: 'desc' } },
      },
    });

    if (!invoice) return fail(res, '发票不存在', 404);

    success(res, invoice);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// ==================== 发票审核 ====================
const auditSchema = z.object({
  action: z.enum(['approve', 'reject']),
  remark: z.string().optional(),
});

router.post('/:id/audit', authorize('invoice:audit'), async (req: Request, res: Response) => {
  try {
    const parsed = auditSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { action, remark } = parsed.data;

    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
    });

    if (!invoice) return fail(res, '发票不存在', 404);
    if (invoice.status !== 'PENDING') return fail(res, '该发票申请已处理');

    const newStatus: InvoiceStatus = action === 'approve' ? 'APPROVED' : 'REJECTED';
    const logAction = action === 'approve' ? 'APPROVED' : 'REJECTED';

    const updated = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.update({
        where: { id: req.params.id },
        data: {
          status: newStatus,
          remark: remark || undefined,
        },
      });

      await tx.invoiceLog.create({
        data: {
          invoiceId: inv.id,
          action: logAction,
          operatorId: req.user!.userId,
          operatorName: req.user!.username,
          content: { action, remark: remark || null },
        },
      });

      return inv;
    });

    success(res, updated, action === 'approve' ? '审核通过' : '已拒绝');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// ==================== 修改发票信息 ====================
const updateInvoiceSchema = z.object({
  title: z.string().min(1).optional(),
  taxNo: z.string().optional(),
  bankName: z.string().optional(),
  bankAccount: z.string().optional(),
  companyAddr: z.string().optional(),
  companyPhone: z.string().optional(),
  remark: z.string().optional(),
});

router.put('/:id', authorize('invoice:edit'), async (req: Request, res: Response) => {
  try {
    const parsed = updateInvoiceSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
    });

    if (!invoice) return fail(res, '发票不存在', 404);

    const updateData = parsed.data;

    // 记录修改前后对比
    const before: Record<string, any> = {};
    const after: Record<string, any> = {};
    for (const [key, value] of Object.entries(updateData)) {
      if (value !== undefined && (invoice as any)[key] !== value) {
        before[key] = (invoice as any)[key];
        after[key] = value;
      }
    }

    if (Object.keys(after).length === 0) {
      return fail(res, '没有需要修改的内容');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.update({
        where: { id: req.params.id },
        data: updateData,
      });

      await tx.invoiceLog.create({
        data: {
          invoiceId: inv.id,
          action: 'UPDATED',
          operatorId: req.user!.userId,
          operatorName: req.user!.username,
          content: { before, after },
        },
      });

      return inv;
    });

    success(res, updated, '修改成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// ==================== 上传发票文件 ====================
const uploadFileSchema = z.object({
  fileUrl: z.string().min(1, '文件地址不能为空'),
  fileName: z.string().min(1, '文件名不能为空'),
});

router.post('/:id/files', authorize('invoice:upload'), async (req: Request, res: Response) => {
  try {
    const parsed = uploadFileSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { fileUrl, fileName } = parsed.data;

    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
    });

    if (!invoice) return fail(res, '发票不存在', 404);
    if (invoice.status !== 'APPROVED' && invoice.status !== 'ISSUED') {
      return fail(res, '当前状态不允许上传文件');
    }

    const result = await prisma.$transaction(async (tx) => {
      const file = await tx.invoiceFile.create({
        data: {
          invoiceId: invoice.id,
          fileUrl,
          fileName,
          uploadedBy: req.user!.username,
        },
      });

      // 上传文件后自动变为 ISSUED 状态
      if (invoice.status === 'APPROVED') {
        await tx.invoice.update({
          where: { id: invoice.id },
          data: { status: 'ISSUED', fileUrl },
        });
      }

      await tx.invoiceLog.create({
        data: {
          invoiceId: invoice.id,
          action: 'UPLOADED',
          operatorId: req.user!.userId,
          operatorName: req.user!.username,
          content: { fileUrl, fileName },
        },
      });

      return file;
    });

    success(res, result, '文件上传成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// ==================== 删除发票文件 ====================
router.delete('/:id/files/:fileId', authorize('invoice:upload'), async (req: Request, res: Response) => {
  try {
    const { id, fileId } = req.params;

    const file = await prisma.invoiceFile.findFirst({
      where: { id: fileId, invoiceId: id },
    });

    if (!file) return fail(res, '文件不存在', 404);

    await prisma.$transaction(async (tx) => {
      await tx.invoiceFile.delete({ where: { id: fileId } });

      await tx.invoiceLog.create({
        data: {
          invoiceId: id,
          action: 'UPLOADED',
          operatorId: req.user!.userId,
          operatorName: req.user!.username,
          content: { action: 'delete', fileUrl: file.fileUrl, fileName: file.fileName },
        },
      });
    });

    success(res, null, '文件已删除');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
