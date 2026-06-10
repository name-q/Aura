import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { NotificationService } from '../../services/notification.service.js';
import { SmsService } from '../../services/sms.service.js';
import { config } from '../../config/index.js';
import { success, fail } from '../../utils/response.js';
import { clientAuth, ClientJwtPayload } from '../../middlewares/clientAuth.js';
import { rateLimit } from '../../middlewares/rateLimit.js';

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

const smsSendSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
});

const smsLoginSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  code: z.string().length(6, '验证码为6位数字'),
});
const registerWithCodeSchema = z.object({
  enterpriseName: z.string().min(2, '企业名称至少 2 个字符'),
  contact: z.string().min(2, '联系人姓名至少 2 个字符'),
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  email: z.string().email('邮箱格式不正确'),
  password: z.string().min(6, '密码至少 6 位'),
  smsCode: z.string().length(6, '验证码为6位数字').optional(),
  licenseImage: z.string().min(1, '营业执照图片地址无效').optional(),
});

const resetPasswordByPhoneSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  code: z.string().length(6, '验证码为6位数字'),
  newPassword: z.string().min(6, '密码至少 6 位'),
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

// GET /api/client/auth/login-methods — 返回可用的登录方式
router.get('/login-methods', async (_req: Request, res: Response) => {
  try {
    const smsEnabled = await SmsService.isEnabled();
    return success(res, { sms: smsEnabled });
  } catch (e: any) {
    return success(res, { sms: false });
  }
});

// POST /api/client/auth/sms/send — 发送验证码
router.post('/sms/send',
  rateLimit({ windowMs: 3600000, max: 10, keyGenerator: req => `sms:ip:${req.ip}`, message: '发送验证码过于频繁，请稍后再试' }),
  async (req: Request, res: Response) => {
  try {
    const parsed = smsSendSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    // 检查 SMS 是否开启
    const enabled = await SmsService.isEnabled();
    if (!enabled) {
      return fail(res, '短信服务未开启');
    }

    const { phone } = parsed.data;
    const result = await SmsService.sendVerificationCode(phone, 'login');

    if (!result.success) {
      return fail(res, result.message);
    }

    return success(res, null, result.message);
  } catch (e: any) {
    return fail(res, e.message || '发送失败', 500);
  }
});

// POST /api/client/auth/sms/login — 短信验证码登录
router.post('/sms/login',
  rateLimit({ windowMs: 300000, max: 5, keyGenerator: req => `sms-login:phone:${req.body?.phone}`, message: '登录尝试过多，请5分钟后再试' }),
  rateLimit({ windowMs: 300000, max: 10, keyGenerator: req => `sms-login:ip:${req.ip}` }),
  async (req: Request, res: Response) => {
  try {
    const parsed = smsLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { phone, code } = parsed.data;

    // 检查 SMS 是否开启
    const enabled = await SmsService.isEnabled();
    if (!enabled) {
      return fail(res, '短信服务未开启');
    }

    // 校验验证码
    const verifyResult = await SmsService.verifyCode(phone, code, 'login');
    if (!verifyResult.success) {
      return fail(res, verifyResult.message);
    }

    // 查找用户
    let user = await prisma.user.findFirst({
      where: {
        OR: [{ phone }, { username: phone }],
        role: { name: { in: ['client', 'customer'] } },
      },
      include: { enterprise: true, role: true },
    });

    if (user && user.status !== 'ACTIVE') {
      return fail(res, '账号已被禁用', 403, 403);
    }

    // 如果用户不存在，自动注册
    if (!user) {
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

      // 生成随机密码（用户可以后续设置）
      const randomPassword = Math.random().toString(36).slice(-12);
      const passwordHash = await bcrypt.hash(randomPassword, 12);

      const result = await prisma.$transaction(async (tx) => {
        const enterprise = await tx.enterprise.create({
          data: {
            name: `企业_${phone.slice(-4)}`,
            contact: phone,
            phone,
            status: 'PENDING',
          },
        });

        const newUser = await tx.user.create({
          data: {
            username: phone,
            passwordHash,
            realName: '',
            phone,
            roleId: clientRole!.id,
            enterpriseId: enterprise.id,
            status: 'ACTIVE',
          },
          include: { enterprise: true, role: true },
        });

        return newUser;
      });

      user = result;

      // 通知：新企业注册
      NotificationService.createAdminNotification(
        'ENTERPRISE',
        '新企业注册（短信登录）',
        `手机号 ${phone} 通过短信登录自动注册`,
        '/enterprises',
        user.enterprise?.id || ''
      ).catch(() => {});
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

// POST /api/client/auth/register
router.post('/register',
  rateLimit({ windowMs: 3600000, max: 5, keyGenerator: req => `register:ip:${req.ip}`, message: '注册请求过于频繁，请稍后再试' }),
  async (req: Request, res: Response) => {
  try {
    const parsed = registerWithCodeSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { enterpriseName, contact, phone, email, password, smsCode, licenseImage } = parsed.data;

    // 如果 SMS 已启用，校验注册验证码
    const smsEnabled = await SmsService.isEnabled();
    if (smsEnabled) {
      if (!smsCode) {
        return fail(res, '请输入短信验证码');
      }
      const verifyResult = await SmsService.verifyCode(phone, smsCode, 'register');
      if (!verifyResult.success) {
        return fail(res, verifyResult.message);
      }

      // SMS 开启时，营业执照必填
      if (!licenseImage) {
        return fail(res, '请上传营业执照图片');
      }
    }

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
          licenseImage,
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
router.post('/login',
  rateLimit({ windowMs: 300000, max: 5, keyGenerator: req => `login:phone:${req.body?.phone}`, message: '登录尝试过多，请5分钟后再试' }),
  rateLimit({ windowMs: 300000, max: 15, keyGenerator: req => `login:ip:${req.ip}` }),
  async (req: Request, res: Response) => {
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
            licenseImage: user.enterprise.licenseImage || null,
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


// POST /api/client/auth/sms/send-register — 发送注册验证码
router.post('/sms/send-register',
  rateLimit({ windowMs: 3600000, max: 10, keyGenerator: req => `sms:ip:${req.ip}`, message: '发送验证码过于频繁，请稍后再试' }),
  async (req: Request, res: Response) => {
  try {
    const parsed = smsSendSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const enabled = await SmsService.isEnabled();
    if (!enabled) {
      return fail(res, '短信服务未开启');
    }

    const { phone } = parsed.data;

    // 检查手机号是否已注册
    const existingUser = await prisma.user.findFirst({
      where: { phone },
    });
    if (existingUser) {
      return fail(res, '该手机号已注册');
    }

    const result = await SmsService.sendVerificationCode(phone, 'register');
    if (!result.success) {
      return fail(res, result.message);
    }

    return success(res, null, result.message);
  } catch (e: any) {
    return fail(res, e.message || '发送失败', 500);
  }
});

// POST /api/client/auth/sms/send-reset — 发送重置密码验证码
router.post('/sms/send-reset',
  rateLimit({ windowMs: 3600000, max: 10, keyGenerator: req => `sms:ip:${req.ip}`, message: '发送验证码过于频繁，请稍后再试' }),
  async (req: Request, res: Response) => {
  try {
    const parsed = smsSendSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const enabled = await SmsService.isEnabled();
    if (!enabled) {
      return fail(res, '短信服务未开启');
    }

    const { phone } = parsed.data;

    // 检查手机号是否存在
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ phone }, { username: phone }],
        role: { name: { in: ['client', 'customer'] } },
      },
    });
    if (!user) {
      // 防止手机号枚举，仍返回成功
      return success(res, null, '如果该手机号已注册，验证码已发送');
    }

    const result = await SmsService.sendVerificationCode(phone, 'reset-password');
    if (!result.success) {
      return fail(res, result.message);
    }

    return success(res, null, '验证码已发送');
  } catch (e: any) {
    return fail(res, e.message || '发送失败', 500);
  }
});

// POST /api/client/auth/reset-password-by-phone — 通过手机验证码重置密码
router.post('/reset-password-by-phone',
  rateLimit({ windowMs: 300000, max: 5, keyGenerator: req => `reset-pwd:phone:${req.body?.phone}`, message: '操作过于频繁，请5分钟后再试' }),
  rateLimit({ windowMs: 300000, max: 10, keyGenerator: req => `reset-pwd:ip:${req.ip}` }),
  async (req: Request, res: Response) => {
  try {
    const parsed = resetPasswordByPhoneSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { phone, code, newPassword } = parsed.data;

    // 检查 SMS 是否开启
    const enabled = await SmsService.isEnabled();
    if (!enabled) {
      return fail(res, '短信服务未开启');
    }

    // 校验验证码
    const verifyResult = await SmsService.verifyCode(phone, code, 'reset-password');
    if (!verifyResult.success) {
      return fail(res, verifyResult.message);
    }

    // 查找用户
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ phone }, { username: phone }],
        role: { name: { in: ['client', 'customer'] } },
      },
    });
    if (!user) {
      return fail(res, '该手机号未注册');
    }

    // 重置密码
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return success(res, null, '密码重置成功，请重新登录');
  } catch (e: any) {
    return fail(res, e.message || '重置失败', 500);
  }
});

export default router;
