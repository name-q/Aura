import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { success, fail } from '../../utils/response.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/client/config - 获取公开配置（运费、版权等）
router.get('/', async (_req: Request, res: Response) => {
  try {
    const configs = await prisma.systemConfig.findMany({
      where: {
        key: {
          in: [
            'siteName',
            'shippingFee',
            'shippingFreeThreshold',
            'copyright',
            'icp',
            'contactPhone',
            'contactEmail',
            'site:logo',
            'footer:title',
            'footer:subtitle',
          ],
        },
      },
    });

    const result: Record<string, string> = {};
    for (const item of configs) {
      result[item.key] = item.value;
    }

    success(res, result);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/client/config/finance - 获取财务配置（银行转账信息、结账日、初始额度）
router.get('/finance', async (_req: Request, res: Response) => {
  try {
    const configs = await prisma.systemConfig.findMany({
      where: { group: 'finance' },
    });

    const result: Record<string, string> = {};
    for (const item of configs) {
      result[item.key] = item.value;
    }

    success(res, result);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/client/config/logo - 获取 Logo 配置（公开接口）
router.get('/logo', async (_req: Request, res: Response) => {
  try {
    const config = await prisma.systemConfig.findUnique({
      where: { key: 'site:logo' },
    });
    success(res, { url: config?.value || '' });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/client/config/register-banner - 获取注册页配置（公开接口）
router.get('/register-banner', async (_req: Request, res: Response) => {
  try {
    const config = await prisma.systemConfig.findUnique({
      where: { key: 'site:register:banner' },
    });
    if (config?.value) {
      try {
        const parsed = JSON.parse(config.value);
        success(res, parsed);
      } catch {
        // 兼容旧数据（纯URL字符串）
        success(res, { url: config.value, title: '', subtitle: '' });
      }
    } else {
      success(res, { url: '', title: '', subtitle: '' });
    }
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
