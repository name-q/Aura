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
      unit: s.unit || '件',
      minOrder: s.minOrder || 1,
    };
  });

  return { products, total: result.total };
}

// 从文本中解析 tool_call（MiMo 模型以文本形式输出 function calling）
function parseTextToolCalls(text: string): Array<{ name: string; arguments: Record<string, any> }> {
  const results: Array<{ name: string; arguments: Record<string, any> }> = [];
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
      params[pm[1]] = isNaN(num) || val === '' ? val : num;
    }
    results.push({ name: fnName, arguments: params });
  }
  return results;
}

// 清理文本中的 tool_call 标签残留
function stripToolCallTags(text: string): string {
  return text
    .replace(/<tool_call>[\s\S]*?<\/tool_call>/g, '')
    .replace(/<tool_call>/g, '')
    .replace(/<\/tool_call>/g, '')
    .replace(/<function[\s\S]*?<\/function>/g, '')
    .replace(/<parameter[\s\S]*?<\/parameter>/g, '')
    .trim();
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

    // === 核心策略 ===
    // MiMo 模型不支持标准 OpenAI function calling 协议。
    // 它的 "tool calling" 是在 content 中输出 <tool_call> 标签文本。
    // 因此：
    // 1. 不传 tools 参数（传了也不走标准协议，反而可能干扰模型行为）
    // 2. 在 system prompt 中用自然语言描述可用工具和调用格式
    // 3. 第一轮：非流式调用，快速拿到完整响应，判断是否有 tool_call
    //    - 有 tool_call → 解析执行搜索 → 第二轮流式输出推荐
    //    - 无 tool_call → 直接流式重新请求（保证用户感知到流式打字效果）

    // 构建 system prompt，包含工具描述
    const toolInstructions = `

你有以下工具可以使用：

## search_products
搜索商城中的商品。调用格式：
<tool_call>
<function=search_products>
<parameter=keyword>搜索关键词</parameter>
</function>
</tool_call>

可选参数：category（分类名）、minPrice（最低价）、maxPrice（最高价）、sortBy（排序：price_asc/price_desc/sales/newest）

规则：
- 当用户询问、查找、推荐商品时，使用此工具搜索
- 可以同时发起多个搜索（输出多个 <tool_call> 块）
- 如果不需要搜索商品，直接用自然语言回复即可，不要输出 <tool_call>`;

    const fullSystemPrompt = systemPrompt + toolInstructions;

    // 构建消息列表
    const messages: any[] = [
      { role: 'system', content: fullSystemPrompt },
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

    // ========== 第一轮：非流式调用，判断意图 ==========
    logger.info(`[AI] First call (non-streaming) for user ${userId}`);
    const firstResponse = await client.chat.completions.create({
      model,
      messages,
      stream: false,
    });

    const firstContent = firstResponse.choices[0]?.message?.content || '';
    logger.info(`[AI] First response length: ${firstContent.length}, contains tool_call: ${firstContent.includes('<tool_call>')}`);

    // 检查是否包含 tool_call
    if (firstContent.includes('<tool_call>')) {
      // ========== 有 tool_call：解析并执行搜索 ==========
      const toolCalls = parseTextToolCalls(firstContent);
      logger.info(`[AI] Parsed ${toolCalls.length} tool calls`);

      const allProducts: any[] = [];
      let totalFound = 0;

      for (const tc of toolCalls) {
        if (tc.name !== 'search_products') continue;
        try {
          logger.info(`[AI] Executing search: ${JSON.stringify(tc.arguments)}`);
          const searchResult = await executeProductSearch(tc.arguments as any);
          allProducts.push(...searchResult.products);
          totalFound += searchResult.total;
        } catch (e) {
          logger.error(`[AI] Search execution failed: ${e}`);
        }
      }

      // 去重
      const uniqueProducts = allProducts
        .filter((p, i, arr) => arr.findIndex(x => x.id === p.id) === i)
        .slice(0, 6);

      // 发送商品卡片
      if (uniqueProducts.length > 0) {
        sendEvent('products', uniqueProducts);
      }

      // ========== 第二轮：流式生成推荐话术 ==========
      const recommendMessages: any[] = [
        {
          role: 'system',
          content: systemPrompt + '\n\n重要：现在请根据搜索结果为用户推荐商品。直接用自然语言回复，不要输出任何 <tool_call> 标签。',
        },
      ];

      // 保留历史上下文
      if (Array.isArray(history)) {
        const historyLimit = Math.min(maxRounds * 2, 40);
        for (const h of history.slice(-historyLimit)) {
          if (h.role === 'user' || h.role === 'assistant') {
            recommendMessages.push({ role: h.role, content: h.content });
          }
        }
      }

      recommendMessages.push({ role: 'user', content: message });
      recommendMessages.push({
        role: 'assistant',
        content: '我来帮你搜索相关商品。',
      });

      // 把搜索结果作为上下文喂给模型
      const searchSummary = uniqueProducts.length > 0
        ? `搜索到 ${totalFound} 件相关商品，以下是精选结果：\n${uniqueProducts.map((p, i) => `${i + 1}. ${p.name} - ¥${p.price}${p.categoryName ? ` [${p.categoryName}]` : ''}`).join('\n')}`
        : '没有搜索到相关商品。';

      recommendMessages.push({
        role: 'user',
        content: `[搜索结果如下，请基于这些信息为我推荐，用自然语言回复]\n${searchSummary}`,
      });

      logger.info(`[AI] Second call (streaming) for recommendation`);
      const stream2 = await client.chat.completions.create({
        model,
        messages: recommendMessages,
        stream: true,
      });

      // 流式输出，带缓冲区过滤残留标签
      let buffer = '';
      const BUFFER_THRESHOLD = 50; // 缓冲字符数，用于检测跨 chunk 的标签

      for await (const chunk of stream2) {
        const delta = chunk.choices[0]?.delta;
        if (delta?.content) {
          buffer += delta.content;

          // 检测缓冲区中是否可能有未完成的标签
          const lastOpenBracket = buffer.lastIndexOf('<');
          if (lastOpenBracket >= 0 && buffer.indexOf('>', lastOpenBracket) < 0 && buffer.length - lastOpenBracket < BUFFER_THRESHOLD) {
            // 可能有未闭合的标签，等更多数据
            continue;
          }

          // 清理完整的 tool_call 标签
          const cleaned = stripToolCallTags(buffer);
          if (cleaned) {
            sendEvent('text', cleaned);
          }
          buffer = '';
        }
      }

      // 刷新剩余缓冲
      if (buffer) {
        const cleaned = stripToolCallTags(buffer);
        if (cleaned) {
          sendEvent('text', cleaned);
        }
      }

    } else {
      // ========== 无 tool_call：直接流式输出 ==========
      // 第一轮已经拿到了完整回复，但为了用户体验（流式打字效果），
      // 我们模拟流式发送已有的内容
      logger.info(`[AI] No tool call, simulating stream from first response`);

      const cleanedContent = stripToolCallTags(firstContent);
      if (cleanedContent) {
        // 按自然段落分块发送，模拟流式效果
        const chunkSize = 4; // 每次发送几个字符
        for (let i = 0; i < cleanedContent.length; i += chunkSize) {
          const slice = cleanedContent.slice(i, i + chunkSize);
          sendEvent('text', slice);
        }
      } else {
        sendEvent('text', '抱歉，我暂时无法回答这个问题，请换个方式描述您的需求。');
      }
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
