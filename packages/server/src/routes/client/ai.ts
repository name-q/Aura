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
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW = 60;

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

// 限流检查
async function checkRateLimit(userId: string): Promise<boolean> {
  const key = `${RATE_LIMIT_PREFIX}${userId}`;
  try {
    const count = await redisClient.incr(key);
    if (count === 1) {
      await redisClient.expire(key, RATE_LIMIT_WINDOW);
    }
    return count <= RATE_LIMIT_MAX;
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
    // category 作为 must 条件而非 filter（需要分词匹配）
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

  if (!apiKey) {
    return fail(res, 'AI 服务未配置', 503, 503);
  }

  const { message, history } = req.body;
  if (!message || typeof message !== 'string') {
    return fail(res, '消息内容不能为空', 400);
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
      for (const h of history.slice(-10)) {
        if (h.role === 'user' || h.role === 'assistant') {
          messages.push({ role: h.role, content: h.content });
        }
      }
    }

    messages.push({ role: 'user', content: message });

    // 第一次调用（非流式），判断是否有 tool_calls
    const firstResponse = await client.chat.completions.create({
      model,
      messages,
      tools,
      stream: false,
    });

    const firstChoice = firstResponse.choices[0];
    const toolCalls = firstChoice.message.tool_calls;

    if (toolCalls && toolCalls.length > 0) {
      // 有 tool_calls，执行搜索
      const toolCall = toolCalls[0] as any;
      const fnArgs = toolCall.function?.arguments || '{}';
      const args = JSON.parse(fnArgs);

      logger.info(`[AI] Tool call: search_products(${JSON.stringify(args)})`);

      const searchResult = await executeProductSearch(args);

      if (searchResult.products.length > 0) {
        sendEvent('products', searchResult.products);
      }

      // 将 tool 结果喂回模型
      messages.push({
        role: 'assistant',
        tool_calls: [
          {
            id: toolCall.id,
            type: 'function',
            function: { name: 'search_products', arguments: fnArgs },
          },
        ],
      });
      messages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify({
          products: searchResult.products,
          total: searchResult.total,
        }),
      });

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
