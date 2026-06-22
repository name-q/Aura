import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { success, fail, paginated } from '../../utils/response.js';
import { search, checkESHealth, getESClient } from '../../services/elasticsearch.js';
import { redisClient } from '../../utils/redis.js';
import { logger } from '../../utils/logger.js';
import { qn, qs } from '../../utils/query.js';

const router = Router();
const prisma = new PrismaClient();
const PRODUCTS_INDEX = 'aura_products';
const HOT_SEARCH_KEY = 'search:hot';
const HOT_SEARCH_TTL = 86400; // 24h

// ============ GET /api/client/products/search ============
router.get('/search', async (req: Request, res: Response) => {
  try {
    const keyword = qs(req.query.keyword) || "";

    const categoryId = qs(req.query.categoryId);
    const minPrice = req.query.minPrice ? parseFloat(req.query.minPrice as string) : undefined;
    const maxPrice = req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : undefined;
    const sort = qs(req.query.sort) || 'relevance';
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);

    // 记录热搜词（异步，不阻塞）
    if (keyword) recordHotSearch(keyword).catch(() => {});

    // 尝试 ES 搜索
    const esHealthy = await checkESHealth();
    if (esHealthy) {
      try {
        const result = await searchFromES({ keyword, categoryId, minPrice, maxPrice, sort, page, pageSize });
        return paginated(res, result.items, result.total, page, pageSize);
      } catch (err) {
        logger.warn(`[Search] ES search failed, falling back to PG: ${(err as Error).message}`);
      }
    }

    // Fallback: PG LIKE 查询
    const result = await searchFromPG({ keyword, categoryId, minPrice, maxPrice, sort, page, pageSize });
    return paginated(res, result.items, result.total, page, pageSize);
  } catch (e: any) {
    logger.error(`[Search] Error: ${e.message}`);
    return fail(res, e.message || '搜索失败', 500);
  }
});

// ============ GET /api/client/products/suggest ============
router.get('/suggest', async (req: Request, res: Response) => {
  try {
    const keyword = qs(req.query.keyword);
    if (!keyword) {
      return success(res, { suggestions: [] });
    }

    const esHealthy = await checkESHealth();
    if (esHealthy) {
      try {
        const suggestions = await suggestFromES(keyword);
        return success(res, { suggestions });
      } catch (err) {
        logger.warn(`[Suggest] ES suggest failed, falling back to PG: ${(err as Error).message}`);
      }
    }

    // Fallback: PG
    const suggestions = await suggestFromPG(keyword);
    return success(res, { suggestions });
  } catch (e: any) {
    return fail(res, e.message || '获取建议失败', 500);
  }
});

// ============ GET /api/client/products/hot-searches ============
router.get('/hot-searches', async (_req: Request, res: Response) => {
  try {
    const keywords = await getHotSearches();
    return success(res, { keywords });
  } catch (e: any) {
    return fail(res, e.message || '获取热搜失败', 500);
  }
});

// ============ ES 搜索实现 ============

interface SearchOptions {
  keyword: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort: string;
  page: number;
  pageSize: number;
}

async function searchFromES(options: SearchOptions) {
  const { keyword, categoryId, minPrice, maxPrice, sort, page, pageSize } = options;

  // 构建 bool query
  const must: any[] = keyword
    ? [
        {
          multi_match: {
            query: keyword,
            fields: ["name^3", "brand^2", "description", "tags"],
            type: "best_fields",
            fuzziness: "AUTO",
          },
        },
      ]
    : [{ match_all: {} }];
  const filter: any[] = [
    { term: { status: 'ON_SALE' } },
  ];

  if (categoryId) {
    filter.push({ term: { categoryId } });
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const range: any = {};
    if (minPrice !== undefined) range.gte = minPrice;
    if (maxPrice !== undefined) range.lte = maxPrice;
    filter.push({ range: { price: range } });
  }

  // 排序
  let sortArr: any[] | undefined;
  switch (sort) {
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
      sortArr = keyword ? undefined : [{ createdAt: "desc" }]; // relevance: 有keyword用_score, 无keyword按最新
  }

  const result = await search(PRODUCTS_INDEX, {
    bool: { must, filter },
  }, {
    from: (page - 1) * pageSize,
    size: pageSize,
    sort: sortArr,
    highlight: {
      fields: {
        name: { pre_tags: ['<em>'], post_tags: ['</em>'] },
        brand: { pre_tags: ['<em>'], post_tags: ['</em>'] },
        description: { pre_tags: ['<em>'], post_tags: ['</em>'], fragment_size: 100 },
      },
    },
  });

  const items = result.hits.map((hit) => {
    const source = hit._source as Record<string, unknown>;
    return {
      ...source,
      _highlight: hit.highlight || {},
    };
  });

  return { items, total: result.total };
}

// ============ PG Fallback 搜索 ============

async function searchFromPG(options: SearchOptions) {
  const { keyword, categoryId, minPrice, maxPrice, sort, page, pageSize } = options;

  const where: Prisma.ProductWhereInput = {
    status: "ON_SALE",
    ...(keyword
      ? {
          OR: [
            { name: { contains: keyword, mode: "insensitive" } },
            { brand: { contains: keyword, mode: "insensitive" } },
            { description: { contains: keyword, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  if (categoryId) {
    where.categoryId = categoryId;
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ createdAt: 'desc' }];
  switch (sort) {
    case 'sales':
      orderBy = [{ salesCount: 'desc' }];
      break;
    case 'newest':
      orderBy = [{ createdAt: 'desc' }];
      break;
  }

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true } },
        images: { where: { type: 'MAIN' }, orderBy: { sort: 'asc' }, take: 1 },
        skus: { where: { status: true }, orderBy: { price: 'asc' } },
      },
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  let items = products.map((p) => {
    const prices = p.skus.map((s) => Number(s.price));
    const price = prices.length > 0 ? Math.min(...prices) : 0;
    const maxP = prices.length > 0 ? Math.max(...prices) : 0;
    return {
      id: p.id,
      name: p.name,
      brand: p.brand || '',
      description: p.description || '',
      categoryId: p.categoryId,
      categoryName: p.category?.name || '',
      price,
      maxPrice: maxP,
      salesCount: p.salesCount,
      image: p.images[0]?.url || '',
      createdAt: p.createdAt,
      unit: p.unit || '件',
      minOrder: p.minOrder || 1,
      _highlight: {} as Record<string, string[]>,
    };
  });

  // 价格筛选（应用层）
  if (minPrice !== undefined) {
    items = items.filter((i) => i.price >= minPrice);
  }
  if (maxPrice !== undefined) {
    items = items.filter((i) => i.price <= maxPrice);
  }

  // 价格排序（应用层）
  if (sort === 'price_asc') {
    items.sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    items.sort((a, b) => b.price - a.price);
  }

  return { items, total };
}

// ============ ES Suggest ============

async function suggestFromES(keyword: string): Promise<string[]> {
  const es = getESClient();
  const result = await es.search({
    index: PRODUCTS_INDEX,
    suggest: {
      product_suggest: {
        prefix: keyword,
        completion: {
          field: 'suggest',
          size: 8,
          skip_duplicates: true,
        },
      },
    },
  });

  const suggestResult = result.suggest?.product_suggest;
  if (!suggestResult || !Array.isArray(suggestResult) || suggestResult.length === 0) {
    return [];
  }
  const options = suggestResult[0]?.options;
  if (!Array.isArray(options)) return [];
  return options.map((opt: any) => opt.text as string);
}

// ============ PG Suggest Fallback ============

async function suggestFromPG(keyword: string): Promise<string[]> {
  const products = await prisma.product.findMany({
    where: {
      status: 'ON_SALE',
      name: { contains: keyword, mode: 'insensitive' },
    },
    select: { name: true },
    take: 8,
  });
  return products.map((p) => p.name);
}

// ============ 热搜词 ============

async function recordHotSearch(keyword: string): Promise<void> {
  try {
    await redisClient.zIncrBy(HOT_SEARCH_KEY, 1, keyword);
    // 设置 TTL（仅在 key 没有 TTL 时设置）
    const ttl = await redisClient.ttl(HOT_SEARCH_KEY);
    if (ttl === -1) {
      await redisClient.expire(HOT_SEARCH_KEY, HOT_SEARCH_TTL);
    }
  } catch (err) {
    logger.warn(`[HotSearch] Failed to record: ${(err as Error).message}`);
  }
}

async function getHotSearches(): Promise<string[]> {
  try {
    // ZREVRANGE with scores, top 10
    const results = await redisClient.zRangeWithScores(HOT_SEARCH_KEY, 0, 9, { REV: true });
    return results.map((r) => r.value);
  } catch (err) {
    logger.warn(`[HotSearch] Failed to get: ${(err as Error).message}`);
    return [];
  }
}

export default router;
