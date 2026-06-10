import { Router, Request, Response } from 'express';
import { PrismaClient, NotificationType, Prisma } from '@prisma/client';
import { clientAuth } from '../../middlewares/clientAuth.js';
import { success, fail, paginated } from '../../utils/response.js';
import { qn, qs } from '../../utils/query.js';

const router = Router();
const prisma = new PrismaClient();

router.use(clientAuth);

// GET /api/client/notifications - 通知列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const type = qs(req.query.type); // supports comma-separated: ORDER,REFUND

    const where: Prisma.NotificationWhereInput = {
      targetType: 'USER',
      targetId: userId,
    };

    if (type) {
      const types = type.split(',').filter(Boolean) as NotificationType[];
      if (types.length === 1) {
        where.type = types[0];
      } else if (types.length > 1) {
        where.type = { in: types };
      }
    }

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

// GET /api/client/notifications/unread-count - 未读数
router.get('/unread-count', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const count = await prisma.notification.count({
      where: {
        targetType: 'USER',
        targetId: userId,
        isRead: false,
      },
    });

    success(res, { count });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/client/notifications/read-all - 全部标记已读
router.put('/read-all', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    await prisma.notification.updateMany({
      where: {
        targetType: 'USER',
        targetId: userId,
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

// PUT /api/client/notifications/:id/read - 标记单条已读
router.put('/:id/read', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const notification = await prisma.notification.findUnique({
      where: { id: req.params.id },
    });

    if (!notification || notification.targetType !== 'USER' || notification.targetId !== userId) {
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
