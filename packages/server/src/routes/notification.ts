import { Router, Request, Response } from 'express';
import { PrismaClient, NotificationType, Prisma } from '@prisma/client';
import { authenticate } from '../middlewares/auth.js';
import { success, fail, paginated } from '../utils/response.js';
import { qn, qs } from '../utils/query.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// GET /api/notifications - 通知列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const type = qs(req.query.type);

    const where: Prisma.NotificationWhereInput = {
      targetType: 'ADMIN',
    };
    if (type) where.type = type as NotificationType;

    const [total, list] = await Promise.all([
      prisma.notification.count({ where }),
      prisma.notification.findMany({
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

// GET /api/notifications/unread-count - 未读数
router.get('/unread-count', async (req: Request, res: Response) => {
  try {
    const count = await prisma.notification.count({
      where: {
        targetType: 'ADMIN',
        isRead: false,
      },
    });

    success(res, { count });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/notifications/read-all - 全部标记已读
router.put('/read-all', async (req: Request, res: Response) => {
  try {
    await prisma.notification.updateMany({
      where: {
        targetType: 'ADMIN',
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    success(res, null, '已全部标记为已读');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/notifications/:id/read - 标记单条已读
router.put('/:id/read', async (req: Request, res: Response) => {
  try {
    const notification = await prisma.notification.findUnique({
      where: { id: req.params.id },
    });

    if (!notification || notification.targetType !== 'ADMIN') {
      return fail(res, '通知不存在', 404);
    }

    await prisma.notification.update({
      where: { id: req.params.id },
      data: { isRead: true, readAt: new Date() },
    });

    success(res, null, '已标记为已读');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
