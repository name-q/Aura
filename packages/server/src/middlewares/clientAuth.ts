import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { fail } from '../utils/response.js';

export interface ClientJwtPayload {
  userId: string;
  enterpriseId: string;
  phone: string;
}

declare global {
  namespace Express {
    interface Request {
      client?: ClientJwtPayload;
    }
  }
}

/**
 * C端用户认证中间件（区别于后台 admin 的 authenticate）
 */
export function clientAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return fail(res, '请先登录', 401, 401);
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, config.jwt.secret) as ClientJwtPayload & { type?: string };
    if (payload.type !== 'client') {
      return fail(res, 'Token 类型错误', 401, 401);
    }
    req.client = {
      userId: payload.userId,
      enterpriseId: payload.enterpriseId,
      phone: payload.phone,
    };
    next();
  } catch {
    return fail(res, 'Token 无效或已过期', 401, 401);
  }
}
