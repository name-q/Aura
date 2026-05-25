import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { sseManager } from '../services/sse.js';
import { logger } from '../utils/logger.js';
import type { JwtPayload } from '../middlewares/auth.js';
import type { ClientJwtPayload } from '../middlewares/clientAuth.js';

const router = Router();

/**
 * GET /api/sse/admin - Admin SSE 连接
 * 支持 Authorization header 或 ?token= query 参数（EventSource 不支持自定义 Header）
 */
router.get('/admin', (req: Request, res: Response) => {
  // 从 header 或 query 获取 token
  const authHeader = req.headers.authorization;
  const queryToken = req.query.token as string | undefined;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : queryToken;

  if (!token) {
    return res.status(401).json({ message: '未认证' });
  }

  try {
    jwt.verify(token, config.jwt.secret) as JwtPayload;
  } catch {
    return res.status(401).json({ message: 'Token 无效' });
  }

  const clientId = randomUUID();

  // 设置 SSE 响应头
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  // 发送初始连接确认
  res.write(`event: connected\n`);
  res.write(`data: ${JSON.stringify({ clientId })}\n\n`);

  // 注册连接
  sseManager.addClient({
    id: clientId,
    res,
    targetType: 'ADMIN',
  });

  // 心跳（每 30 秒）
  const heartbeat = setInterval(() => {
    try {
      res.write(`:heartbeat\n\n`);
    } catch {
      clearInterval(heartbeat);
      sseManager.removeClient(clientId);
    }
  }, 30000);

  // 连接关闭时清理
  req.on('close', () => {
    clearInterval(heartbeat);
    sseManager.removeClient(clientId);
  });
});

/**
 * GET /api/sse/client - Client SSE 连接
 * 支持 Authorization header 或 ?token= query 参数
 */
router.get('/client', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const queryToken = req.query.token as string | undefined;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : queryToken;

  if (!token) {
    return res.status(401).json({ message: '未认证' });
  }

  let payload: ClientJwtPayload;
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as ClientJwtPayload & { type?: string };
    if (decoded.type !== 'client') {
      return res.status(401).json({ message: 'Token 类型错误' });
    }
    payload = decoded;
  } catch {
    return res.status(401).json({ message: 'Token 无效' });
  }

  const clientId = randomUUID();
  const userId = payload.userId;

  // 设置 SSE 响应头
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  // 发送初始连接确认
  res.write(`event: connected\n`);
  res.write(`data: ${JSON.stringify({ clientId })}\n\n`);

  // 注册连接
  sseManager.addClient({
    id: clientId,
    res,
    targetType: 'USER',
    targetId: userId,
  });

  // 心跳
  const heartbeat = setInterval(() => {
    try {
      res.write(`:heartbeat\n\n`);
    } catch {
      clearInterval(heartbeat);
      sseManager.removeClient(clientId);
    }
  }, 30000);

  // 连接关闭时清理
  req.on('close', () => {
    clearInterval(heartbeat);
    sseManager.removeClient(clientId);
  });
});

export default router;
