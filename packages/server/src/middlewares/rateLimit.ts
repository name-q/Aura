import { Request, Response, NextFunction } from 'express';
import { redisClient, ensureRedisConnected } from '../utils/redis.js';
import { fail } from '../utils/response.js';

interface RateLimitOptions {
  /** 时间窗口（毫秒） */
  windowMs: number;
  /** 窗口内最大请求数 */
  max: number;
  /** 生成限流 key 的函数 */
  keyGenerator: (req: Request) => string;
  /** 超限提示语 */
  message?: string;
}

/**
 * Redis 限流中间件工厂函数
 * 基于固定窗口计数器，简单高效
 */
export function rateLimit(options: RateLimitOptions) {
  const { windowMs, max, keyGenerator, message = '请求过于频繁，请稍后再试' } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await ensureRedisConnected();
      const key = `rl:${keyGenerator(req)}`;
      const count = await redisClient.incr(key);

      // 第一次请求时设置过期时间
      if (count === 1) {
        await redisClient.pExpire(key, windowMs);
      }

      if (count > max) {
        // 获取 key 剩余 TTL 用于 Retry-After header
        const ttl = await redisClient.pTTL(key);
        const retryAfter = Math.ceil((ttl > 0 ? ttl : windowMs) / 1000);
        res.set('Retry-After', String(retryAfter));
        return fail(res, message, 429, 429);
      }

      next();
    } catch {
      // Redis 异常时不阻塞请求，降级放行
      next();
    }
  };
}
