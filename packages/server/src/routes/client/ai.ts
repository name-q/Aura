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

// 从文本中解析 tool_call（MiMo 模型以文本形式输出 function calling）
function parseTextToolCalls(text: string): Array<{ name: string; arguments: string }> {
  const results: Array<{ name: string; arguments: string }> = [];
  const toolCallRegex = /<tool_call>\s*<function=(\w+)>([\s\S]*?)<\/function>\s*<\/tool_call>/g;
  let match;
  while ((match = toolCallRegex.exec(text)) !== null) {
    const fnName = match[1];
    const body = match[2];
    const params: Record<string, any> = {};
    const paramRegex = /<parameter=(\w+)>([\s\S]*?)<\/parameter>/g;
    let pm;
    while ((pm = paramRegex.exec(body)) !== null) {
      const val = pm[2].trim();
      const num = Number(val);
      params[pm[1]] = isNaN(num) ? val : num;
    }
    results.push({ name: fnName, arguments: JSON.stringify(params) });
  }
  return results;
}

// 检测文本中是否包含 tool_call 标签
function containsToolCall(text: string): boolean {
  return text.includes('<tool_call>');
}

// GET /api/client/ai/config — 获取C端AI展示配置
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

  // 对话轮数限制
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

    if (Array.isArray(history)) {
      const historyLimit = Math.min(maxRounds * 2, 40);
      for (const h of history.slice(-historyLimit)) {
        if (h.role === 'user' || h.role === 'assistant') {
          messages.push({ role: h.role, content: h.content });
        }
      }
    }

    messages.push({ role: 'user', content: message });

    // 策略：一次流式调用，累积 content，检测到 <tool_call> 就中断并执行
    // 如果模型走标准 tool_calls 字段，也能处理
    const stream = await client.chat.completions.create({
      model,
      messages,
      tools,
      stream: true,
    });

    let accumulatedContent = '';
    let standardToolCalls: Array<{ id: string; function: { name: string; arguments: string } }> = [];
    let currentToolCall: { id: string; function: { name: string; arguments: string } } | null = null;
    let hasStandardToolCalls = false;
    let sentText = false;

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      const finishReason = chunk.choices[0]?.finish_reason;

      // 处理标准 tool_calls 增量
      if (delta?.tool_calls && delta.tool_calls.length > 0) {
        hasStandardToolCalls = true;
        for (const tc of delta.tool_calls) {
          if (tc.index !== undefined && tc.id) {
            // 新的 tool call
            if (currentToolCall) {
              standardToolCalls.push(currentToolCall);
            }
            currentToolCall = { id: tc.id, function: { name: tc.function?.name || '', arguments: '' } };
          }
          if (currentToolCall && tc.function?.arguments) {
            currentToolCall.function.arguments += tc.function.arguments;
          }
          if (currentToolCall && tc.function?.name) {
            currentToolCall.function.name = tc.function.name;
          }
        }
      }

      // 处理 content 增量
      if (delta?.content) {
        accumulatedContent += delta.content;
        // 不立即发送，等流结束后判断
      }

      // 流结束
      if (finishReason === 'stop' || finishReason === 'tool_calls') {
        if (currentToolCall) {
          standardToolCalls.push(currentToolCall);
          currentToolCall = null;
        }
        break;
      }
    }

    // 判断是否有 tool calls 需要执行
    let toolCallsToExecute: Array<{ name: string; arguments: string }> = [];

    if (hasStandardToolCalls && standardToolCalls.length > 0) {
      // 标准 tool_calls
      toolCallsToExecute = standardToolCalls.map(tc => ({
        name: tc.function.name,
        arguments: tc.function.arguments,
      }));
      logger.info(`[AI] Standard tool_calls detected: ${toolCallsToExecute.length}`);
    } else if (accumulatedContent && containsToolCall(accumulatedContent)) {
      // 文本格式 tool_calls（MiMo 兜底）
      toolCallsToExecute = parseTextToolCalls(accumulatedContent);
      logger.info(`[AI] Text tool_calls detected: ${toolCallsToExecute.length}`);
    }

    if (toolCallsToExecute.length > 0) {
      // 执行搜索
      const allProducts: any[] = [];
      let totalFound = 0;

      for (const tc of toolCallsToExecute) {
        if (tc.name !== 'search_products') continue;
        try {
          const args = JSON.parse(tc.arguments);
          logger.info(`[AI] Executing search_products(${JSON.stringify(args)})`);
          const searchResult = await executeProductSearch(args);
          allProducts.push(...searchResult.products);
          totalFound += searchResult.total;
        } catch (e) {
          logger.error(`[AI] Failed to parse/execute tool call: ${e}`);
        }
      }

      // 去重
      const uniqueProducts = allProducts.filter((p, i, arr) => arr.findIndex(x => x.id === p.id) === i).slice(0, 6);

      if (uniqueProducts.length > 0) {
        sendEvent('products', uniqueProducts);
      }

      // 构建第二轮消息：把搜索结果喂回模型生成推荐话术
      if (hasStandardToolCalls && standardToolCalls.length > 0) {
        // 标准格式：用 tool role 回传
        messages.push({
          role: 'assistant',
          tool_calls: standardToolCalls.map(tc => ({
            id: tc.id,
            type: 'function',
            function: { name: tc.function.name, arguments: tc.function.arguments },
          })),
        });
        for (const tc of standardToolCalls) {
          if (tc.function.name !== 'search_products') continue;
          try {
            const args = JSON.parse(tc.function.arguments);
            const result = await executeProductSearch(args);
            messages.push({
              role: 'tool',
              tool_call_id: tc.id,
              content: JSON.stringify({ products: result.products, total: result.total }),
            });
          } catch (e) {
            messages.push({
              role: 'tool',
              tool_call_id: tc.id,
              content: JSON.stringify({ products: [], total: 0 }),
            });
          }
        }
      } else {
        // 文本格式 tool_calls：以 user 消息形式喂回搜索结果
        messages.push({
          role: 'assistant',
          content: '我来帮你搜索相关商品...',
        });
        messages.push({
          role: 'user',
          content: `[系统：以下是搜索到的商品结果，请基于这些结果为用户推荐商品，不要再调用工具，直接用自然语言回复]\n${JSON.stringify({ products: uniqueProducts, total: totalFound })}`,
        });
      }

      // 第二轮流式生成推荐话术
      const stream2 = await client.chat.completions.create({
        model,
        messages,
        stream: true,
      });

      for await (const chunk of stream2) {
        const delta = chunk.choices[0]?.delta;
        if (delta?.content) {
          // 再次过滤：如果模型又输出了 tool_call 标签，不发送
          if (!containsToolCall(delta.content)) {
            sendEvent('text', delta.content);
          }
        }
      }
    } else if (accumulatedContent) {
      // 没有 tool calls，纯文本回复，直接发送累积内容
      sendEvent('text', accumulatedContent);
    } else {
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
