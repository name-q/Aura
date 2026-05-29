import { Router, Request, Response } from 'express';
import { authenticate, authorize } from '../middlewares/auth.js';
import { settingService } from '../services/setting.service.js';
import { success, fail } from '../utils/response.js';

const router = Router();

router.use(authenticate);

// GET /api/admin/cloud-services/ai — 获取AI配置
router.get('/', authorize('system:config'), async (_req: Request, res: Response) => {
  try {
    const enabled = await settingService.get('ai:enabled');
    const provider = await settingService.get('ai:provider');
    const apiKey = await settingService.get('ai:apiKey');
    const baseUrl = await settingService.get('ai:baseUrl');
    const model = await settingService.get('ai:model');
    const systemPrompt = await settingService.get('ai:systemPrompt');
    const avatar = await settingService.get('ai:avatar');
    const suggestedQuestions = await settingService.get('ai:suggestedQuestions');
    const maxRounds = await settingService.get('ai:maxRounds');
    const rateLimitMax = await settingService.get('ai:rateLimitMax');
    const rateLimitWindow = await settingService.get('ai:rateLimitWindow');

    // apiKey 脱敏
    let maskedKey = '';
    if (apiKey) {
      if (apiKey.length > 8) {
        maskedKey = apiKey.slice(0, 3) + '****' + apiKey.slice(-4);
      } else {
        maskedKey = '****';
      }
    }

    success(res, {
      enabled: enabled === 'true',
      provider: provider || 'mimo',
      apiKey: maskedKey,
      baseUrl: baseUrl || 'https://api.xiaomimimo.com/v1',
      model: model || '',
      systemPrompt: systemPrompt || '',
      avatar: avatar || '',
      suggestedQuestions: suggestedQuestions ? JSON.parse(suggestedQuestions) : [],
      maxRounds: maxRounds ? parseInt(maxRounds, 10) : 20,
      rateLimitMax: rateLimitMax ? parseInt(rateLimitMax, 10) : 10,
      rateLimitWindow: rateLimitWindow ? parseInt(rateLimitWindow, 10) : 60,
    });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/admin/cloud-services/ai — 保存AI配置
router.put('/', authorize('system:config'), async (req: Request, res: Response) => {
  try {
    const {
      enabled, provider, apiKey, baseUrl, model, systemPrompt,
      avatar, suggestedQuestions, maxRounds, rateLimitMax, rateLimitWindow,
    } = req.body;

    const items: { key: string; value: string; group: string }[] = [];

    if (enabled !== undefined) {
      items.push({ key: 'ai:enabled', value: String(!!enabled), group: 'ai' });
    }
    if (provider !== undefined) {
      items.push({ key: 'ai:provider', value: provider, group: 'ai' });
    }
    if (apiKey !== undefined) {
      // 如果是脱敏值（包含****），保留原值
      if (!apiKey.includes('****')) {
        items.push({ key: 'ai:apiKey', value: apiKey, group: 'ai' });
      }
    }
    if (baseUrl !== undefined) {
      items.push({ key: 'ai:baseUrl', value: baseUrl, group: 'ai' });
    }
    if (model !== undefined) {
      items.push({ key: 'ai:model', value: model, group: 'ai' });
    }
    if (systemPrompt !== undefined) {
      items.push({ key: 'ai:systemPrompt', value: systemPrompt, group: 'ai' });
    }
    if (avatar !== undefined) {
      items.push({ key: 'ai:avatar', value: avatar || '', group: 'ai' });
    }
    if (suggestedQuestions !== undefined) {
      items.push({ key: 'ai:suggestedQuestions', value: JSON.stringify(suggestedQuestions || []), group: 'ai' });
    }
    if (maxRounds !== undefined) {
      items.push({ key: 'ai:maxRounds', value: String(maxRounds), group: 'ai' });
    }
    if (rateLimitMax !== undefined) {
      items.push({ key: 'ai:rateLimitMax', value: String(rateLimitMax), group: 'ai' });
    }
    if (rateLimitWindow !== undefined) {
      items.push({ key: 'ai:rateLimitWindow', value: String(rateLimitWindow), group: 'ai' });
    }

    if (items.length > 0) {
      await settingService.batchUpdate(items);
    }

    success(res, null, 'AI 配置已更新');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/admin/cloud-services/ai/models — 获取可用模型列表
router.post('/models', authorize('system:config'), async (req: Request, res: Response) => {
  try {
    // 优先使用请求体中的配置，否则从数据库读取
    let { apiKey, baseUrl } = req.body;

    if (!apiKey || apiKey.includes('****')) {
      apiKey = await settingService.get('ai:apiKey');
    }
    if (!baseUrl) {
      baseUrl = await settingService.get('ai:baseUrl') || 'https://api.xiaomimimo.com/v1';
    }

    if (!apiKey) {
      return fail(res, '请先配置 API Key');
    }

    const { default: OpenAI } = await import('openai');
    const client = new OpenAI({
      apiKey,
      baseURL: baseUrl,
      timeout: 30000,
      defaultHeaders: { 'api-key': apiKey },
    });

    const response = await client.models.list();
    const models: { id: string; name: string }[] = [];

    for await (const m of response) {
      models.push({ id: m.id, name: m.id });
    }

    success(res, models);
  } catch (e: any) {
    fail(res, e.message || '获取模型列表失败', 500);
  }
});

// POST /api/admin/cloud-services/ai/test — 测试连接
router.post('/test', authorize('system:config'), async (req: Request, res: Response) => {
  try {
    let { apiKey, baseUrl, model } = req.body;

    if (!apiKey || apiKey.includes('****')) {
      apiKey = await settingService.get('ai:apiKey');
    }
    if (!baseUrl) {
      baseUrl = await settingService.get('ai:baseUrl') || 'https://api.xiaomimimo.com/v1';
    }
    if (!model) {
      model = await settingService.get('ai:model');
    }

    if (!apiKey) {
      return fail(res, '请先配置 API Key');
    }
    if (!model) {
      return fail(res, '请先选择模型');
    }

    const { default: OpenAI } = await import('openai');
    const client = new OpenAI({
      apiKey,
      baseURL: baseUrl,
      timeout: 30000,
      defaultHeaders: { 'api-key': apiKey },
    });

    const completion = await client.chat.completions.create({
      model,
      messages: [{ role: 'user', content: 'say ok' }],
      max_completion_tokens: 5,
      temperature: 0,
    });

    const reply = completion.choices?.[0]?.message?.content || '';
    success(res, { reply, model }, '连接成功');
  } catch (e: any) {
    const msg = e.message || '连接测试失败';
    if (msg.includes('401') || msg.includes('Unauthorized') || msg.includes('auth')) {
      return fail(res, 'API Key 无效，请检查后重试');
    }
    if (msg.includes('404') || msg.includes('not found')) {
      return fail(res, '模型不存在，请检查模型ID');
    }
    if (msg.includes('timeout') || msg.includes('ETIMEDOUT')) {
      return fail(res, '连接超时，MiMo 服务响应较慢，请稍后重试');
    }
    fail(res, msg, 500);
  }
});

export default router;
