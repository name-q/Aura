import { Router, Request, Response } from 'express';
import { clientAuth } from '../../middlewares/clientAuth.js';
import { settingService } from '../../services/setting.service.js';
import { search, checkESHealth } from '../../services/elasticsearch.js';
import { redisClient } from '../../utils/redis.js';
import { logger } from '../../utils/logger.js';
import { fail } from '../../utils/response.js';

const router = Router();
const PRODUCTS_INDEX = 'aura_products';
const RATE_LIMIT_PREFIX = 'ai:ratelimit:';

// Function calling tool 定义
const tools: any[] = [
  {
    type: 'function',
    function: {
      name: 'search_products',
      description: '搜索商城中的商品，根据用户需求查找匹配的商品',
      parameters: {
        type: 'object',
        properties: {
          keyword: { type: 'string', description: '搜索关键词' },
          category: { type: 'string', description: '商品分类名称' },
          minPrice: { type: 'number', description: '最低价格' },
          maxPrice: { type: 'number', description: '最高价格' },
          sortBy: {
            type: 'string',
            enum: ['price_asc', 'price_desc', 'sales', 'newest'],
            description: '排序方式',
          },
        },
        required: ['keyword'],
      },
    },
  },
];

// 获取限流配置
async function getRateLimitConfig(): Promise<{ max: number; window: number }> {
  try {
    const max = await settingService.get('ai:rateLimitMax');
    const window = await settingService.get('ai:rateLimitWindow');
    return {
      max: max ? parseInt(max, 10) : 10,
      window: window ? parseInt(window, 10) : 60,
    };
  } catch {
    return { max: 10, window: 60 };
  }
}

// 限流检查
async function checkRateLimit(userId: string): Promise<boolean> {
  const { max, window } = await getRateLimitConfig();
  const key = `${RATE_LIMIT_PREFIX}${userId}`;
  try {
    const count = await redisClient.incr(key);
    if (count === 1) {
      await redisClient.expire(key, window);
    }
    return count <= max;
  } catch {
    return true;
  }
}

// 执行商品搜索
async function executeProductSearch(params: {
  keyword: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
}) {
  const { keyword, category, minPrice, maxPrice, sortBy } = params;

  const must: any[] = keyword
    ? [
        {
          multi_match: {
            query: keyword,
            fields: ['name^3', 'brand^2', 'description', 'tags'],
            type: 'best_fields',
            fuzziness: 'AUTO',
          },
        },
      ]
    : [{ match_all: {} }];

  const filter: any[] = [{ term: { status: 'ON_SALE' } }];

  if (category) {
    must.push({
      multi_match: {
        query: category,
        fields: ['categoryName', 'categoryPath'],
      },
    });
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const range: any = {};
    if (minPrice !== undefined) range.gte = minPrice;
    if (maxPrice !== undefined) range.lte = maxPrice;
    filter.push({ range: { price: range } });
  }

  let sortArr: any[] | undefined;
  switch (sortBy) {
    case 'price_asc':
      sortArr = [{ price: 'asc' }];
      break;
    case 'price_desc':
      sortArr = [{ price: 'desc' }];
      break;
    case 'sales':
      sortArr = [{ salesCount: 'desc' }];
      break;
    case 'newest':
      sortArr = [{ createdAt: 'desc' }];
      break;
    default:
      sortArr = keyword ? undefined : [{ salesCount: 'desc' }];
  }

  const esHealthy = await checkESHealth();
  if (!esHealthy) {
    return { products: [], total: 0 };
  }

  const result = await search(PRODUCTS_INDEX, { bool: { must, filter } }, {
    from: 0,
    size: 6,
    sort: sortArr,
  });

  const products = result.hits.map((hit) => {
    const s = hit._source as any;
    return {
      id: s.id,
      name: s.name,
      price: s.price,
      image: s.image || '',
      salesCount: s.salesCount || 0,
      categoryName: s.categoryName || '',
    };
  });

  return { products, total: result.total };
}

// GET /api/client/ai/config — 获取C端AI展示配置（头像、推荐问题、轮数限制）
router.get('/config', clientAuth, async (_req: Request, res: Response) => {
  try {
    const enabled = await settingService.get('ai:enabled');
    if (enabled !== 'true') {
      return fail(res, 'AI 导购服务暂未开启', 503, 503);
    }

    const avatar = await settingService.get('ai:avatar');
    const suggestedQuestions = await settingService.get('ai:suggestedQuestions');
    const maxRounds = await settingService.get('ai:maxRounds');

    res.json({
      code: 0,
      data: {
        avatar: avatar || '',
        suggestedQuestions: suggestedQuestions ? JSON.parse(suggestedQuestions) : [],
        maxRounds: maxRounds ? parseInt(maxRounds, 10) : 20,
      },
    });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/client/ai/chat — SSE 流式对话
router.post('/chat', clientAuth, async (req: Request, res: Response) => {
  const userId = req.client!.userId;

  // 限流检查
  const allowed = await checkRateLimit(userId);
  if (!allowed) {
    return fail(res, '请求过于频繁，请稍后再试', 429, 429);
  }

  // 检查 AI 是否启用
  const enabled = await settingService.get('ai:enabled');
  if (enabled !== 'true') {
    return fail(res, 'AI 导购服务暂未开启', 503, 503);
  }

  const apiKey = await settingService.get('ai:apiKey');
  const baseUrl = await settingService.get('ai:baseUrl') || 'https://api.xiaomimimo.com/v1';
  const model = await settingService.get('ai:model') || 'mimo-v2.5-pro';
  const systemPrompt = await settingService.get('ai:systemPrompt') || '你是一个专业的商城AI导购助手。帮助用户找到合适的商品，提供购买建议。回答要简洁友好，适当使用emoji。当用户询问商品时，使用search_products工具搜索商品。';
  const maxRoundsStr = await settingService.get('ai:maxRounds');
  const maxRounds = maxRoundsStr ? parseInt(maxRoundsStr, 10) : 20;

  if (!apiKey) {
    return fail(res, 'AI 服务未配置', 503, 503);
  }

  const { message, history } = req.body;
  if (!message || typeof message !== 'string') {
    return fail(res, '消息内容不能为空', 400);
  }

  // 对话轮数限制：history 中每对 user+assistant 算一轮
  if (Array.isArray(history)) {
    const userMsgCount = history.filter((h: any) => h.role === 'user').length;
    if (userMsgCount >= maxRounds) {
      return fail(res, `已达到最大对话轮数（${maxRounds}轮），请开启新对话`, 429, 429);
    }
  }

  // 设置 SSE 响应头
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const sendEvent = (event: string, data: any) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const { default: OpenAI } = await import('openai');
    const client = new OpenAI({ apiKey, baseURL: baseUrl, timeout: 60000 });

    // 构建消息列表
    const messages: any[] = [
      { role: 'system', content: systemPrompt },
    ];

    // 限制历史消息数量（取最近的轮次）
    if (Array.isArray(history)) {
      const historyLimit = Math.min(maxRounds * 2, 40); // 每轮2条消息
      for (const h of history.slice(-historyLimit)) {
        if (h.role === 'user' || h.role === 'assistant') {
          messages.push({ role: h.role, content: h.content });
        }
      }
    }

    messages.push({ role: 'user', content: message });

    // 从文本中解析 tool_call（兜底：部分模型不走标准 tool_calls 字段，以文本输出）
    function parseTextToolCalls(text: string): Array<{ name: string; arguments: string }> {
      const results: Array<{ name: string; arguments: string }> = [];
      // 匹配 <tool_call> <function=name> <parameter=key>value</parameter> </function> </tool_call>
      const toolCallRegex = /<tool_call>\s*<function=(\w+)>(.*?)<\/function>\s*<\/tool_call>/gs;
      let match;
      while ((match = toolCallRegex.exec(text)) !== null) {
        const fnName = match[1];
        const body = match[2];
        const params: Record<string, any> = {};
        const paramRegex = /<parameter=(\w+)>(.*?)<\/parameter>/gs;
        let pm;
        while ((pm = paramRegex.exec(body)) !== null) {
          const val = pm[2].trim();
          // 尝试转数字
          const num = Number(val);
          params[pm[1]] = isNaN(num) ? val : num;
        }
        results.push({ name: fnName, arguments: JSON.stringify(params) });
      }
      return results;
    }

    // 第一次调用（非流式），判断是否有 tool_calls
    const firstResponse = await client.chat.completions.create({
      model,
      messages,
      tools,
      stream: false,
    });

    const firstChoice = firstResponse.choices[0];
    let toolCalls = firstChoice.message.tool_calls;

    // 兜底：如果模型以文本形式输出 tool_call（MiMo 等模型的行为）
    let textToolCalls: Array<{ name: string; arguments: string }> = [];
    if ((!toolCalls || toolCalls.length === 0) && firstChoice.message.content) {
      textToolCalls = parseTextToolCalls(firstChoice.message.content);
    }

    const hasToolCalls = (toolCalls && toolCalls.length > 0) || textToolCalls.length > 0;

    if (hasToolCalls) {
      // 收集所有搜索结果
      const allProducts: any[] = [];
      let totalFound = 0;

      if (toolCalls && toolCalls.length > 0) {
        // 标准 OpenAI tool_calls 格式
        for (const toolCall of toolCalls) {
          const tc = toolCall as any;
          if (tc.function?.name !== 'search_products') continue;
          const fnArgs = tc.function?.arguments || '{}';
          const args = JSON.parse(fnArgs);
          logger.info(`[AI] Tool call (standard): search_products(${JSON.stringify(args)})`);
          const searchResult = await executeProductSearch(args);
          allProducts.push(...searchResult.products);
          totalFound += searchResult.total;
        }

        // 将 tool 结果喂回模型
        messages.push({
          role: 'assistant',
          tool_calls: toolCalls.map((tc: any) => ({
            id: tc.id,
            type: 'function',
            function: { name: tc.function.name, arguments: tc.function.arguments },
          })),
        });
        for (const tc of toolCalls) {
          const tcAny = tc as any;
          const fnArgs = tcAny.function?.arguments || '{}';
          const args = JSON.parse(fnArgs);
          const result = await executeProductSearch(args);
          messages.push({
            role: 'tool',
            tool_call_id: tcAny.id,
            content: JSON.stringify({ products: result.products, total: result.total }),
          });
        }
      } else {
        // 文本格式 tool_calls（MiMo 兜底）
        for (const tc of textToolCalls) {
          if (tc.name !== 'search_products') continue;
          const args = JSON.parse(tc.arguments);
          logger.info(`[AI] Tool call (text-parsed): search_products(${JSON.stringify(args)})`);
          const searchResult = await executeProductSearch(args);
          allProducts.push(...searchResult.products);
          totalFound += searchResult.total;
        }

        // 以用户消息形式把搜索结果喂回模型（不走 tool 协议，因为模型不支持）
        messages.push({
          role: 'assistant',
          content: '我来搜索一下商品...',
        });
        messages.push({
          role: 'user',
          content: `[系统：以下是搜索到的商品结果，请基于这些结果给用户推荐]\n${JSON.stringify({ products: allProducts, total: totalFound })}`,
        });
      }

      // 去重
      const uniqueProducts = allProducts.filter((p, i, arr) => arr.findIndex(x => x.id === p.id) === i).slice(0, 6);

      if (uniqueProducts.length > 0) {
        sendEvent('products', uniqueProducts);
      }

      // 流式生成推荐话术
      const stream = await client.chat.completions.create({
        model,
        messages,
        stream: true,
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        if (delta?.content) {
          sendEvent('text', delta.content);
        }
      }
    } else if (firstChoice.message.content) {
      // 无 tool_calls，直接有内容 → 流式重新请求
      const stream = await client.chat.completions.create({
        model,
        messages,
        stream: true,
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        if (delta?.content) {
          sendEvent('text', delta.content);
        }
      }
    } else {
      // 空响应
      sendEvent('text', '抱歉，我暂时无法回答这个问题，请换个方式描述您的需求。');
    }

    sendEvent('done', {});
  } catch (e: any) {
    logger.error(`[AI Chat] Error: ${e.message}`);
    sendEvent('error', { message: e.message || 'AI 服务异常' });
  } finally {
    res.end();
  }
});

export default router;
