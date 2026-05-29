import { Router, Request, Response } from 'express';
import { authenticate, authorize } from '../middlewares/auth.js';
import { settingService } from '../services/setting.service.js';
import { testOssConnection, OssConfig } from '../services/oss.service.js';
import { success, fail } from '../utils/response.js';
import aiRouter from './ai.js';

const router = Router();

router.use(authenticate);

// 挂载 AI 子路由 → /api/admin/cloud-services/ai/*
router.use('/ai', aiRouter);

// GET /api/admin/cloud-services — 获取所有云服务配置
router.get('/', authorize('system:config'), async (_req: Request, res: Response) => {
  try {
    const smsEnabled = await settingService.get('cloud:sms:enabled');
    const smsConfig = await settingService.get('cloud:sms:config');
    const ossEnabled = await settingService.get('cloud:oss:enabled');
    const ossConfig = await settingService.get('cloud:oss:config');
    const aiEnabled = await settingService.get('ai:enabled');
    const aiApiKey = await settingService.get('ai:apiKey');

    // 解析配置，隐藏敏感字段
    let smsData = null;
    if (smsConfig) {
      try {
        const parsed = JSON.parse(smsConfig);
        smsData = {
          ...parsed,
          accessKeySecret: parsed.accessKeySecret ? '******' : '',
        };
      } catch { smsData = null; }
    }

    let ossData = null;
    if (ossConfig) {
      try {
        const parsed = JSON.parse(ossConfig);
        ossData = {
          ...parsed,
          accessKeySecret: parsed.accessKeySecret ? '******' : '',
        };
      } catch { ossData = null; }
    }

    success(res, {
      sms: {
        enabled: smsEnabled === 'true',
        config: smsData,
      },
      oss: {
        enabled: ossEnabled === 'true',
        config: ossData,
      },
      ai: {
        enabled: aiEnabled === 'true',
        configured: !!aiApiKey,
      },
    });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/admin/cloud-services/sms — 更新SMS配置
router.put('/sms', authorize('system:config'), async (req: Request, res: Response) => {
  try {
    const { enabled, config } = req.body;

    const items: { key: string; value: string; group: string }[] = [];

    if (enabled !== undefined) {
      items.push({ key: 'cloud:sms:enabled', value: String(!!enabled), group: 'cloud' });
    }

    if (config) {
      // 如果 secret 是 ******, 保留原值
      if (config.accessKeySecret === '******') {
        const existing = await settingService.get('cloud:sms:config');
        if (existing) {
          try {
            const parsed = JSON.parse(existing);
            config.accessKeySecret = parsed.accessKeySecret;
          } catch { /* ignore */ }
        }
      }
      items.push({ key: 'cloud:sms:config', value: JSON.stringify(config), group: 'cloud' });
    }

    if (items.length > 0) {
      await settingService.batchUpdate(items);
    }

    success(res, null, 'SMS 配置已更新');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/admin/cloud-services/oss — 更新OSS配置
router.put('/oss', authorize('system:config'), async (req: Request, res: Response) => {
  try {
    const { enabled, config } = req.body;

    const items: { key: string; value: string; group: string }[] = [];

    if (enabled !== undefined) {
      items.push({ key: 'cloud:oss:enabled', value: String(!!enabled), group: 'cloud' });
    }

    if (config) {
      // 如果 secret 是 ******, 保留原值
      if (config.accessKeySecret === '******') {
        const existing = await settingService.get('cloud:oss:config');
        if (existing) {
          try {
            const parsed = JSON.parse(existing);
            config.accessKeySecret = parsed.accessKeySecret;
          } catch { /* ignore */ }
        }
      }
      items.push({ key: 'cloud:oss:config', value: JSON.stringify(config), group: 'cloud' });
    }

    if (items.length > 0) {
      await settingService.batchUpdate(items);
    }

    success(res, null, 'OSS 配置已更新');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/admin/cloud-services/oss/test — 测试OSS连接
router.post('/oss/test', authorize('system:config'), async (req: Request, res: Response) => {
  try {
    const { accessKeyId, accessKeySecret, endpoint, bucket, internal } = req.body;

    if (!accessKeyId || !accessKeySecret || !endpoint || !bucket) {
      return fail(res, '请填写完整的 OSS 配置信息');
    }

    // 如果 secret 是 ******, 从数据库取真实值
    let realSecret = accessKeySecret;
    if (accessKeySecret === '******') {
      const existing = await settingService.get('cloud:oss:config');
      if (existing) {
        try {
          const parsed = JSON.parse(existing);
          realSecret = parsed.accessKeySecret;
        } catch { /* ignore */ }
      }
    }

    const config: OssConfig = {
      accessKeyId,
      accessKeySecret: realSecret,
      endpoint,
      bucket,
      internal: !!internal,
    };

    const result = await testOssConnection(config);

    if (result.success) {
      success(res, result, result.message);
    } else {
      fail(res, result.message);
    }
  } catch (e: any) {
    fail(res, e.message || '测试连接失败', 500);
  }
});


// POST /api/admin/cloud-services/sms/test — 发送测试短信
router.post('/sms/test', authorize('system:config'), async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return fail(res, '请输入测试手机号');
    }

    // 动态导入 SmsService
    const { SmsService } = await import('../services/sms.service.js');
    const result = await SmsService.sendTestSms(phone);

    if (result.success) {
      success(res, null, result.message);
    } else {
      fail(res, result.message);
    }
  } catch (e: any) {
    fail(res, e.message || '测试发送失败', 500);
  }
});

export default router;
