import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { NotificationService } from '../../services/notification.service.js';
import { config } from '../../config/index.js';
import { success, fail } from '../../utils/response.js';
import { clientAuth, ClientJwtPayload } from '../../middlewares/clientAuth.js';

const router = Router();
const prisma = new PrismaClient();

// ==================== Schemas ====================

const registerSchema = z.object({
  enterpriseName: z.string().min(2, '企业名称至少 2 个字符'),
  contact: z.string().min(2, '联系人姓名至少 2 个字符'),
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  email: z.string().email('邮箱格式不正确'),
  password: z.string().min(6, '密码至少 6 位'),
});

const loginSchema = z.object({
  phone: z.string().min(1, '手机号不能为空'),
  password: z.string().min(1, '密码不能为空'),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('邮箱格式不正确'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token 不能为空'),
  password: z.string().min(6, '密码至少 6 位'),
});

const updateProfileSchema = z.object({
  realName: z.string().min(1).optional(),
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确').optional(),
  email: z.string().email('邮箱格式不正确').optional(),
  avatar: z.string().optional(),
});

// ==================== Helpers ====================

function signClientToken(payload: ClientJwtPayload): string {
  return jwt.sign(
    { ...payload, type: 'client' },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn as string } as jwt.SignOptions
  );
}

// ==================== Routes ====================

// POST /api/client/auth/register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { enterpriseName, contact, phone, email, password } = parsed.data;

    // 检查手机号是否已注册
    const existingUser = await prisma.user.findFirst({
      where: { phone },
    });
    if (existingUser) {
      return fail(res, '该手机号已注册');
    }

    // 检查邮箱是否已注册
    const existingEmail = await prisma.user.findFirst({
      where: { email },
    });
    if (existingEmail) {
      return fail(res, '该邮箱已注册');
    }

    // 确保有 client 角色
    let clientRole = await prisma.role.findFirst({
      where: { name: 'client' },
    });
    if (!clientRole) {
      clientRole = await prisma.role.create({
        data: {
          name: 'client',
          description: 'C端企业用户',
          permissions: JSON.parse('[]'),
          isSystem: true,
        },
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // 事务：创建企业 + 用户
    const result = await prisma.$transaction(async (tx) => {
      const enterprise = await tx.enterprise.create({
        data: {
          name: enterpriseName,
          contact,
          phone,
          status: 'PENDING',
        },
      });

      const user = await tx.user.create({
        data: {
          username: phone,
          passwordHash,
          realName: contact,
          phone,
          email,
          roleId: clientRole!.id,
          enterpriseId: enterprise.id,
          status: 'ACTIVE',
        },
      });

      return { user, enterprise };
    });

    // 通知：企业注册
    NotificationService.createAdminNotification(
      'ENTERPRISE',
      '新企业注册',
      `企业「${result.enterprise.name}」提交注册申请`,
      '/enterprises',
      result.enterprise.id
    ).catch(() => {});

    const token = signClientToken({
      userId: result.user.id,
      enterpriseId: result.enterprise.id,
      phone,
    });

    return success(res, {
      token,
      user: {
        id: result.user.id,
        phone: result.user.phone,
        realName: result.user.realName,
        email: result.user.email,
        enterprise: {
          id: result.enterprise.id,
          name: result.enterprise.name,
          status: result.enterprise.status,
        },
      },
    }, '注册成功');
  } catch (e: any) {
    return fail(res, e.message || '注册失败', 500);
  }
});

// POST /api/client/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { phone, password } = parsed.data;

    // 通过手机号查找用户（C端用户用手机号登录）
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ phone }, { username: phone }],
        role: { name: { in: ['client', 'customer'] } },
      },
      include: { enterprise: true, role: true },
    });

    if (!user) {
      return fail(res, '手机号或密码错误', 401, 401);
    }

    if (user.status !== 'ACTIVE') {
      return fail(res, '账号已被禁用', 403, 403);
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return fail(res, '手机号或密码错误', 401, 401);
    }

    // 更新最后登录时间
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signClientToken({
      userId: user.id,
      enterpriseId: user.enterpriseId || '',
      phone: user.phone || '',
    });

    return success(res, {
      token,
      user: {
        id: user.id,
        phone: user.phone,
        realName: user.realName,
        email: user.email,
        avatar: user.avatar,
        enterprise: user.enterprise
          ? {
              id: user.enterprise.id,
              name: user.enterprise.name,
              status: user.enterprise.status,
            }
          : null,
      },
    });
  } catch (e: any) {
    return fail(res, e.message || '登录失败', 500);
  }
});

// POST /api/client/auth/forgot-password
router.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { email } = parsed.data;

    const user = await prisma.user.findFirst({
      where: { email, role: { name: { in: ['client', 'customer'] } } },
    });

    // 无论用户是否存在，都返回成功（防止邮箱枚举）
    if (user) {
      // 生成重置 token（有效期 30 分钟）
      const resetToken = jwt.sign(
        { userId: user.id, purpose: 'reset-password' },
        config.jwt.secret,
        { expiresIn: '30m' } as jwt.SignOptions
      );

      // TODO: 发送重置邮件，包含 resetToken
      // 开发阶段先记录日志
      console.log(`[Password Reset] User: ${user.email}, Token: ${resetToken}`);
    }

    return success(res, null, '如果该邮箱已注册，重置链接已发送到您的邮箱');
  } catch (e: any) {
    return fail(res, e.message || '操作失败', 500);
  }
});

// POST /api/client/auth/reset-password
router.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { token, password } = parsed.data;

    // 验证 token
    let payload: any;
    try {
      payload = jwt.verify(token, config.jwt.secret);
    } catch {
      return fail(res, '重置链接已过期或无效');
    }

    if (payload.purpose !== 'reset-password') {
      return fail(res, '无效的重置链接');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.update({
      where: { id: payload.userId },
      data: { passwordHash },
    });

    return success(res, null, '密码重置成功，请重新登录');
  } catch (e: any) {
    return fail(res, e.message || '重置失败', 500);
  }
});

// GET /api/client/auth/profile
router.get('/profile', clientAuth, async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.client!.userId },
      include: { enterprise: true },
    });

    if (!user) {
      return fail(res, '用户不存在', 404, 404);
    }

    return success(res, {
      id: user.id,
      phone: user.phone,
      email: user.email,
      realName: user.realName,
      avatar: user.avatar,
      enterprise: user.enterprise
        ? {
            id: user.enterprise.id,
            name: user.enterprise.name,
            status: user.enterprise.status,
            balance: user.enterprise.balance.toString(),
          }
        : null,
      createdAt: user.createdAt,
    });
  } catch (e: any) {
    return fail(res, e.message || '获取失败', 500);
  }
});

// PUT /api/client/auth/profile
router.put('/profile', clientAuth, async (req: Request, res: Response) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const data = parsed.data;

    // 如果修改手机号，检查是否已被占用
    if (data.phone) {
      const existing = await prisma.user.findFirst({
        where: { phone: data.phone, id: { not: req.client!.userId } },
      });
      if (existing) {
        return fail(res, '该手机号已被使用');
      }
    }

    // 如果修改邮箱，检查是否已被占用
    if (data.email) {
      const existing = await prisma.user.findFirst({
        where: { email: data.email, id: { not: req.client!.userId } },
      });
      if (existing) {
        return fail(res, '该邮箱已被使用');
      }
    }

    const user = await prisma.user.update({
      where: { id: req.client!.userId },
      data,
      include: { enterprise: true },
    });

    return success(res, {
      id: user.id,
      phone: user.phone,
      email: user.email,
      realName: user.realName,
      avatar: user.avatar,
      enterprise: user.enterprise
        ? {
            id: user.enterprise.id,
            name: user.enterprise.name,
            status: user.enterprise.status,
          }
        : null,
    }, '更新成功');
  } catch (e: any) {
    return fail(res, e.message || '更新失败', 500);
  }
});

export default router;
