import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { config } from '../config/index.js';
import { success, fail } from '../utils/response.js';
import { authenticate, JwtPayload } from '../middlewares/auth.js';

const router = Router();
const prisma = new PrismaClient();

const loginSchema = z.object({
  username: z.string().min(1, '用户名不能为空'),
  password: z.string().min(1, '密码不能为空'),
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, parsed.error.errors[0].message);
  }

  const { username, password } = parsed.data;

  const user = await prisma.user.findUnique({
    where: { username },
    include: { role: true, enterprise: true },
  });

  if (!user) {
    return fail(res, '用户名或密码错误', 401, 401);
  }

  if (user.status !== 'ACTIVE') {
    return fail(res, '账号已被禁用', 403, 403);
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    return fail(res, '用户名或密码错误', 401, 401);
  }

  const payload: JwtPayload = {
    userId: user.id,
    username: user.username,
    roleId: user.roleId,
    enterpriseId: user.enterpriseId || undefined,
  };

  const token = jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as string,
  } as jwt.SignOptions);

  // 更新最后登录时间
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return success(res, {
    token,
    user: {
      id: user.id,
      username: user.username,
      realName: user.realName,
      avatar: user.avatar,
      role: { id: user.role.id, name: user.role.name, permissions: user.role.permissions },
      enterprise: user.enterprise ? { id: user.enterprise.id, name: user.enterprise.name } : null,
    },
  });
});

// GET /api/auth/me
router.get('/me', authenticate, async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    include: { role: true, enterprise: true },
  });

  if (!user) {
    return fail(res, '用户不存在', 404, 404);
  }

  return success(res, {
    id: user.id,
    username: user.username,
    realName: user.realName,
    phone: user.phone,
    email: user.email,
    avatar: user.avatar,
    role: { id: user.role.id, name: user.role.name, permissions: user.role.permissions },
    enterprise: user.enterprise
      ? { id: user.enterprise.id, name: user.enterprise.name, balance: user.enterprise.balance.toString() }
      : null,
  });
});

// POST /api/auth/change-password
router.post('/change-password', authenticate, async (req: Request, res: Response) => {
  const schema = z.object({
    oldPassword: z.string().min(1),
    newPassword: z.string().min(6, '新密码至少 6 位'),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, parsed.error.errors[0].message);
  }

  const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
  if (!user) {
    return fail(res, '用户不存在', 404, 404);
  }

  const isValid = await bcrypt.compare(parsed.data.oldPassword, user.passwordHash);
  if (!isValid) {
    return fail(res, '原密码错误');
  }

  const hash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: hash },
  });

  return success(res, null, '密码修改成功');
});

export default router;
