import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { config } from '../config/index.js';
import { fail } from '../utils/response.js';

const prisma = new PrismaClient();

export interface JwtPayload {
  userId: string;
  username: string;
  roleId: string;
  enterpriseId?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      permissions?: string[];
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return fail(res, '未登录或 Token 已过期', 401, 401);
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, config.jwt.secret) as JwtPayload;
    req.user = payload;
    next();
  } catch {
    return fail(res, 'Token 无效或已过期', 401, 401);
  }
}

/**
 * 权限校验中间件
 * 传入所需权限码，用户拥有其中任一即可通过
 * 支持通配符：permissions 包含 '*' 时跳过所有检查
 * 支持向后兼容：拥有 finance:invoice 的用户自动拥有所有 invoice:* 权限
 */
export function authorize(...requiredPermissions: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return fail(res, '未登录', 401, 401);
    }

    try {
      const role = await prisma.role.findUnique({
        where: { id: req.user.roleId },
        select: { permissions: true },
      });

      if (!role) {
        return fail(res, '角色不存在', 403, 403);
      }

      const userPermissions = role.permissions as string[];
      req.permissions = userPermissions;

      // 如果不需要特定权限，直接放行
      if (requiredPermissions.length === 0) {
        return next();
      }

      // 通配符：拥有 '*' 权限跳过所有检查
      if (userPermissions.includes('*')) {
        return next();
      }

      // 向后兼容：finance:invoice 等同于所有 invoice:* 权限
      const effectivePermissions = [...userPermissions];
      if (userPermissions.includes('finance:invoice')) {
        effectivePermissions.push('invoice:view', 'invoice:audit', 'invoice:edit', 'invoice:upload');
      }

      // 用户拥有任一所需权限即可通过
      const hasPermission = requiredPermissions.some((p) => effectivePermissions.includes(p));

      if (!hasPermission) {
        return fail(res, '无操作权限', 403, 403);
      }

      next();
    } catch (e: any) {
      return fail(res, '权限校验失败', 500, 500);
    }
  };
}
