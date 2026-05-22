import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { fail } from '../utils/response.js';

const prisma = new PrismaClient();

/**
 * 企业审核拦截中间件
 * 只在 SMS 开启时生效：如果用户企业状态不是 APPROVED，返回 403
 * SMS 关闭时不拦截（兼容旧的密码登录流程）
 */
export async function enterpriseCheck(req: Request, res: Response, next: NextFunction) {
  try {
    // 检查 SMS 是否开启
    const smsEnabled = await prisma.systemConfig.findUnique({
      where: { key: 'cloud:sms:enabled' },
    });

    // SMS 未开启时不拦截
    if (smsEnabled?.value !== 'true') {
      return next();
    }

    // 获取当前用户的企业信息
    const enterpriseId = req.client?.enterpriseId;
    if (!enterpriseId) {
      return fail(res, '企业信息不存在', 403, 403);
    }

    const enterprise = await prisma.enterprise.findUnique({
      where: { id: enterpriseId },
      select: { status: true },
    });

    if (!enterprise) {
      return fail(res, '企业信息不存在', 403, 403);
    }

    if (enterprise.status !== 'APPROVED') {
      return fail(res, '您的企业账号正在审核中，审核通过后即可购买商品', 403, 403);
    }

    next();
  } catch (err: any) {
    return fail(res, '系统错误', 500);
  }
}
