import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { authenticate } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// GET /api/users - 用户列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 20;
    const keyword = (req.query.keyword as string) || '';

    const where: any = {};
    if (keyword) {
      where.OR = [
        { username: { contains: keyword, mode: 'insensitive' } },
        { realName: { contains: keyword, mode: 'insensitive' } },
        { phone: { contains: keyword } },
        { email: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: { role: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);

    // 移除密码字段
    const safeItems = items.map(({ passwordHash, ...rest }) => rest);
    success(res, { items: safeItems, total, page, pageSize });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/users - 创建用户
router.post('/', async (req: Request, res: Response) => {
  try {
    const { username, password, realName, phone, email, roleId, status } = req.body;
    if (!username) return fail(res, '用户名不能为空');
    if (!password) return fail(res, '密码不能为空');
    if (!roleId) return fail(res, '请选择角色');

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        username,
        passwordHash,
        realName: realName || null,
        phone: phone || null,
        email: email || null,
        roleId,
        status: status || 'ACTIVE',
      },
      include: { role: { select: { id: true, name: true } } },
    });

    const { passwordHash: _, ...safeUser } = user;
    success(res, safeUser, '创建成功');
  } catch (e: any) {
    if (e.code === 'P2002') return fail(res, '用户名已存在');
    fail(res, e.message, 500);
  }
});

// PUT /api/users/:id - 更新用户
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { username, password, realName, phone, email, roleId, status } = req.body;
    const id = req.params.id as string;

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return fail(res, '用户不存在', 404, 404);

    const updateData: any = {};
    if (username !== undefined) updateData.username = username;
    if (password) updateData.passwordHash = await bcrypt.hash(password, 10);
    if (realName !== undefined) updateData.realName = realName || null;
    if (phone !== undefined) updateData.phone = phone || null;
    if (email !== undefined) updateData.email = email || null;
    if (roleId !== undefined) updateData.roleId = roleId;
    if (status !== undefined) updateData.status = status;

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      include: { role: { select: { id: true, name: true } } },
    });

    const { passwordHash: _, ...safeUser } = user;
    success(res, safeUser, '更新成功');
  } catch (e: any) {
    if (e.code === 'P2002') return fail(res, '用户名已存在');
    fail(res, e.message, 500);
  }
});

// DELETE /api/users/:id - 删除用户
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return fail(res, '用户不存在', 404, 404);
    if (user.username === 'admin') return fail(res, '不能删除管理员账号');

    await prisma.user.delete({ where: { id } });
    success(res, null, '删除成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
