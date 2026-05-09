import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { clientAuth } from '../../middlewares/clientAuth.js';
import { success, fail } from '../../utils/response.js';

const router = Router();
const prisma = new PrismaClient();

router.use(clientAuth);

// ==================== Schemas ====================

const addressSchema = z.object({
  name: z.string().min(1, '收货人姓名不能为空'),
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  province: z.string().min(1, '省份不能为空'),
  city: z.string().min(1, '城市不能为空'),
  district: z.string().min(1, '区县不能为空'),
  detail: z.string().min(1, '详细地址不能为空'),
  isDefault: z.boolean().optional().default(false),
});

// ==================== Routes ====================

// GET /api/client/addresses - 获取地址列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const list = await prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { id: 'desc' }],
    });

    success(res, list);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/client/addresses - 新增地址
router.post('/', async (req: Request, res: Response) => {
  try {
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const userId = req.client!.userId;
    const data = parsed.data;

    // 检查是否是第一个地址
    const count = await prisma.address.count({ where: { userId } });
    const shouldBeDefault = count === 0 ? true : data.isDefault;

    // 如果设为默认，将其他地址取消默认
    if (shouldBeDefault) {
      await prisma.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        userId,
        name: data.name,
        phone: data.phone,
        province: data.province,
        city: data.city,
        district: data.district,
        detail: data.detail,
        isDefault: shouldBeDefault,
      },
    });

    success(res, address, '添加成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/client/addresses/:id - 编辑地址
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const userId = req.client!.userId;
    const data = parsed.data;

    const existing = await prisma.address.findUnique({
      where: { id: req.params.id },
    });
    if (!existing || existing.userId !== userId) {
      return fail(res, '地址不存在', 404);
    }

    // 如果设为默认，将其他地址取消默认
    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId, isDefault: true, id: { not: req.params.id } },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.update({
      where: { id: req.params.id },
      data: {
        name: data.name,
        phone: data.phone,
        province: data.province,
        city: data.city,
        district: data.district,
        detail: data.detail,
        isDefault: data.isDefault,
      },
    });

    success(res, address, '更新成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// DELETE /api/client/addresses/:id - 删除地址
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const existing = await prisma.address.findUnique({
      where: { id: req.params.id },
    });
    if (!existing || existing.userId !== userId) {
      return fail(res, '地址不存在', 404);
    }

    await prisma.address.delete({ where: { id: req.params.id } });

    // 如果删除的是默认地址，将最新的一个设为默认
    if (existing.isDefault) {
      const latest = await prisma.address.findFirst({
        where: { userId },
        orderBy: { id: 'desc' },
      });
      if (latest) {
        await prisma.address.update({
          where: { id: latest.id },
          data: { isDefault: true },
        });
      }
    }

    success(res, null, '删除成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/client/addresses/:id/default - 设为默认地址
router.put('/:id/default', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const existing = await prisma.address.findUnique({
      where: { id: req.params.id },
    });
    if (!existing || existing.userId !== userId) {
      return fail(res, '地址不存在', 404);
    }

    // 将其他地址取消默认
    await prisma.address.updateMany({
      where: { userId, isDefault: true, id: { not: req.params.id } },
      data: { isDefault: false },
    });

    const address = await prisma.address.update({
      where: { id: req.params.id },
      data: { isDefault: true },
    });

    success(res, address, '已设为默认地址');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
