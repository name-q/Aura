import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { fail } from '../utils/response.js';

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

export function authorize(..._permissions: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return fail(res, '未登录', 401, 401);
    }
    // TODO: 从数据库/缓存获取角色权限并校验
    // 暂时放行，后续实现 RBAC
    next();
  };
}
