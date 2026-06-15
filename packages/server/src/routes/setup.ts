import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from '../config/index.js';
import { success, fail } from '../utils/response.js';
import { JwtPayload } from '../middlewares/auth.js';

const router = Router();
const prisma = new PrismaClient();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 锁文件路径: server/data/.setup.lock
const DATA_DIR = path.resolve(__dirname, '../../data');
const LOCK_FILE = path.resolve(DATA_DIR, '.setup.lock');

/** 检查是否已初始化 */
function isSetupCompleted(): boolean {
  return fs.existsSync(LOCK_FILE);
}

/** 写入锁文件 */
function writeLockFile(username: string): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const content = JSON.stringify({
    initializedAt: new Date().toISOString(),
    initializedBy: username,
  });
  fs.writeFileSync(LOCK_FILE, content, 'utf-8');
}

// GET /api/setup/status — 检查初始化状态（公开，无需鉴权）
router.get('/status', (_req: Request, res: Response) => {
  const initialized = isSetupCompleted();
  return success(res, { initialized });
});

// POST /api/setup/initialize — 执行初始化
const setupSchema = z.object({
  username: z.string().min(3, '用户名至少 3 个字符').max(32),
  password: z.string().min(6, '密码至少 6 位').max(64),
  realName: z.string().optional(),
});

router.post('/initialize', async (req: Request, res: Response) => {
  // 已初始化则拒绝
  if (isSetupCompleted()) {
    return fail(res, '系统已初始化，无法重复执行', 403, 403);
  }

  const parsed = setupSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, parsed.error.errors[0].message);
  }

  const { username, password, realName } = parsed.data;

  // 检查用户名是否已存在
  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    return fail(res, '该用户名已被使用');
  }

  // 确保 super_admin 角色存在
  let superAdminRole = await prisma.role.findFirst({
    where: { name: 'super_admin' },
  });

  if (!superAdminRole) {
    superAdminRole = await prisma.role.create({
      data: {
        name: 'super_admin',
        description: '超级管理员',
        permissions: JSON.parse(JSON.stringify(['*'])),
        isSystem: true,
      },
    });
  }

  // 创建管理员账户
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      username,
      passwordHash,
      realName: realName || '管理员',
      roleId: superAdminRole.id,
      status: 'ACTIVE',
    },
    include: { role: true },
  });

  // 写入锁文件
  writeLockFile(username);

  // 自动签发 token，完成初始化后直接登录
  const payload: JwtPayload = {
    userId: user.id,
    username: user.username,
    roleId: user.roleId,
    enterpriseId: undefined,
  };

  const token = jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as string,
  } as jwt.SignOptions);

  return success(res, {
    token,
    user: {
      id: user.id,
      username: user.username,
      realName: user.realName,
      avatar: user.avatar,
      role: { id: user.role.id, name: user.role.name, permissions: user.role.permissions },
      enterprise: null,
    },
  }, '初始化成功');
});

export default router;
export { isSetupCompleted };
