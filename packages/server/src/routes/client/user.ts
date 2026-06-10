import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { clientAuth } from '../../middlewares/clientAuth.js';
import { success, fail } from '../../utils/response.js';
import { rateLimit } from '../../middlewares/rateLimit.js';
import { SmsService } from '../../services/sms.service.js';

const router = Router();
const prisma = new PrismaClient();

router.use(clientAuth);

// ==================== Schemas ====================

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, '当前密码不能为空'),
  newPassword: z.string().min(6, '新密码至少 6 位'),
});

const sendChangePhoneCodeSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
});

const changePhoneSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  code: z.string().length(6, '验证码为6位数字'),
});

const changeEmailSchema = z.object({
  email: z.string().email('邮箱格式不正确'),
  password: z.string().min(1, '请输入密码验证身份'),
});

// ==================== Routes ====================

// PUT /api/client/user/password - 修改密码
router.put('/password', async (req: Request, res: Response) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { currentPassword, newPassword } = parsed.data;
    const userId = req.client!.userId;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return fail(res, '用户不存在', 404);
    }

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      return fail(res, '当前密码不正确');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    success(res, null, '密码修改成功');
  } catch (e: any) {
    fail(res, e.message || '修改密码失败', 500);
  }
});

// POST /api/client/user/phone/send-code - 发送换绑手机验证码
router.post('/phone/send-code',
  rateLimit({ windowMs: 60000, max: 1, keyGenerator: req => `change-phone-code:user:${req.client!.userId}`, message: '验证码发送过于频繁，请60秒后再试' }),
  rateLimit({ windowMs: 3600000, max: 10, keyGenerator: req => `change-phone-code:ip:${req.ip}` }),
  async (req: Request, res: Response) => {
  try {
    const parsed = sendChangePhoneCodeSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const enabled = await SmsService.isEnabled();
    if (!enabled) {
      return fail(res, '短信服务未开启');
    }

    const { phone } = parsed.data;
    const userId = req.client!.userId;

    // 检查新手机号是否已被占用
    const existing = await prisma.user.findFirst({
      where: { phone, id: { not: userId } },
    });
    if (existing) {
      return fail(res, '该手机号已被其他账号使用');
    }

    const result = await SmsService.sendVerificationCode(phone, 'change-phone');
    if (!result.success) {
      return fail(res, result.message);
    }

    return success(res, null, result.message);
  } catch (e: any) {
    fail(res, e.message || '发送失败', 500);
  }
});

// PUT /api/client/user/phone - 更换手机号（短信验证）
router.put('/phone',
  rateLimit({ windowMs: 86400000, max: 3, keyGenerator: req => `change-phone:user:${req.client!.userId}`, message: '更换手机号次数已达上限，请24小时后再试' }),
  async (req: Request, res: Response) => {
  try {
    const parsed = changePhoneSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { phone, code } = parsed.data;
    const userId = req.client!.userId;

    // 检查 SMS 是否开启
    const enabled = await SmsService.isEnabled();
    if (!enabled) {
      return fail(res, '短信服务未开启');
    }

    // 校验验证码
    const verifyResult = await SmsService.verifyCode(phone, code, 'change-phone');
    if (!verifyResult.success) {
      return fail(res, verifyResult.message);
    }

    // 检查手机号是否已被占用
    const existing = await prisma.user.findFirst({
      where: { phone, id: { not: userId } },
    });
    if (existing) {
      return fail(res, '该手机号已被其他账号使用');
    }

    await prisma.user.update({
      where: { id: userId },
      data: { phone },
    });

    success(res, { phone }, '手机号更换成功');
  } catch (e: any) {
    fail(res, e.message || '更换手机号失败', 500);
  }
});

// PUT /api/client/user/email - 更换邮箱
router.put('/email', async (req: Request, res: Response) => {
  try {
    const parsed = changeEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }

    const { email, password } = parsed.data;
    const userId = req.client!.userId;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return fail(res, '用户不存在', 404);
    }

    // 验证密码
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return fail(res, '密码不正确');
    }

    // 检查邮箱是否已被占用
    const existing = await prisma.user.findFirst({
      where: { email, id: { not: userId } },
    });
    if (existing) {
      return fail(res, '该邮箱已被其他账号使用');
    }

    await prisma.user.update({
      where: { id: userId },
      data: { email },
    });

    success(res, { email }, '邮箱更换成功');
  } catch (e: any) {
    fail(res, e.message || '更换邮箱失败', 500);
  }
});

export default router;
