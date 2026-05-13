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
  province: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  detail: z.string().min(1, '详细地址不能为空'),
  provinceCode: z.string().optional(),
  cityCode: z.string().optional(),
  districtCode: z.string().optional(),
  isDefault: z.boolean().optional().default(false),
}).refine(
  (data) => {
    // 要么传 code（自动填充名称），要么传文本名称
    const hasCode = data.provinceCode && data.cityCode && data.districtCode;
    const hasText = data.province && data.city && data.district;
    return hasCode || hasText;
  },
  { message: '省市区信息不完整，请传入 provinceCode/cityCode/districtCode 或 province/city/district' }
);

const reorderSchema = z.object({
  ids: z.array(z.string()).min(1, '地址ID列表不能为空'),
});

// ==================== Helper ====================

/** 根据 code 查询 Region 名称，填充地址文本字段 */
async function resolveRegionNames(data: {
  province?: string;
  city?: string;
  district?: string;
  provinceCode?: string;
  cityCode?: string;
  districtCode?: string;
}) {
  if (data.provinceCode && data.cityCode && data.districtCode) {
    const regions = await prisma.region.findMany({
      where: { code: { in: [data.provinceCode, data.cityCode, data.districtCode] } },
    });
    const regionMap = new Map(regions.map(r => [r.code, r.name]));

    return {
      province: regionMap.get(data.provinceCode) || data.province || '',
      city: regionMap.get(data.cityCode) || data.city || '',
      district: regionMap.get(data.districtCode) || data.district || '',
      provinceCode: data.provinceCode,
      cityCode: data.cityCode,
      districtCode: data.districtCode,
    };
  }

  // 兼容旧逻辑：纯文本
  return {
    province: data.province || '',
    city: data.city || '',
    district: data.district || '',
    provinceCode: data.provinceCode || null,
    cityCode: data.cityCode || null,
    districtCode: data.districtCode || null,
  };
}

// ==================== Routes ====================

// GET /api/client/addresses - 获取地址列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.client!.userId;

    const list = await prisma.address.findMany({
      where: { userId },
      orderBy: [{ sort: 'asc' }, { isDefault: 'desc' }, { id: 'desc' }],
    });

    success(res, list);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/client/addresses/reorder - 批量更新排序
router.put('/reorder', async (req: Request, res: Response) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const userId = req.client!.userId;
    const { ids } = parsed.data;

    // 验证所有地址都属于当前用户
    const addresses = await prisma.address.findMany({
      where: { id: { in: ids }, userId },
      select: { id: true },
    });

    if (addresses.length !== ids.length) {
      return fail(res, '部分地址不存在或无权操作', 403);
    }

    // 批量更新排序值，ids 数组的顺序即为排序顺序
    await prisma.$transaction(
      ids.map((id, index) =>
        prisma.address.update({
          where: { id },
          data: { sort: index },
        })
      )
    );

    // 返回更新后的列表
    const list = await prisma.address.findMany({
      where: { userId },
      orderBy: [{ sort: 'asc' }, { isDefault: 'desc' }, { id: 'desc' }],
    });

    success(res, list, '排序已更新');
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

    // 解析地区名称
    const regionData = await resolveRegionNames(data);

    // 检查是否是第一个地址
    const count = await prisma.address.count({ where: { userId } });
    const shouldBeDefault = count === 0 ? true : data.isDefault;

    // 新地址排序值为当前最大值+1
    const maxSort = await prisma.address.aggregate({
      where: { userId },
      _max: { sort: true },
    });
    const nextSort = (maxSort._max.sort ?? -1) + 1;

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
        province: regionData.province,
        city: regionData.city,
        district: regionData.district,
        detail: data.detail,
        provinceCode: regionData.provinceCode,
        cityCode: regionData.cityCode,
        districtCode: regionData.districtCode,
        isDefault: shouldBeDefault,
        sort: nextSort,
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

    // 解析地区名称
    const regionData = await resolveRegionNames(data);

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
        province: regionData.province,
        city: regionData.city,
        district: regionData.district,
        detail: data.detail,
        provinceCode: regionData.provinceCode,
        cityCode: regionData.cityCode,
        districtCode: regionData.districtCode,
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
        orderBy: { sort: 'asc' },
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
