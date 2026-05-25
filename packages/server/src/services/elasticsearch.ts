import { Client } from '@elastic/elasticsearch';
// ES mapping types
import { logger } from '../utils/logger.js';

let client: Client | null = null;

/**
 * 获取 ES 客户端单例
 */
export function getESClient(): Client {
  if (!client) {
    const node = process.env.ELASTICSEARCH_URL || process.env.ES_URL || 'http://localhost:9200';
    client = new Client({ node });
  }
  return client;
}

/**
 * ES 连接健康检查
 */
export async function checkESHealth(): Promise<boolean> {
  try {
    const res = await getESClient().cluster.health();
    return res.status === 'green' || res.status === 'yellow';
  } catch {
    return false;
  }
}

// ============ IK 分词器检测 ============

let ikAvailable: boolean | null = null;

async function checkIKAnalyzer(): Promise<boolean> {
  if (ikAvailable !== null) return ikAvailable;
  try {
    await getESClient().indices.analyze({
      analyzer: 'ik_max_word',
      text: '测试',
    });
    ikAvailable = true;
    logger.info('[ES] IK analyzer available');
  } catch {
    ikAvailable = false;
    logger.warn('[ES] IK analyzer not available, falling back to standard');
  }
  return ikAvailable;
}

function getAnalyzer(useIK: boolean, type: 'ik_max_word' | 'ik_smart'): string {
  return useIK ? type : 'standard';
}

// ============ aura_products 索引 ============

const PRODUCTS_INDEX = 'aura_products';

export async function ensureIndex(): Promise<void> {
  const es = getESClient();
  const exists = await es.indices.exists({ index: PRODUCTS_INDEX });
  if (exists) {
    logger.info(`[ES] Index "${PRODUCTS_INDEX}" already exists`);
    return;
  }

  const useIK = await checkIKAnalyzer();

  const properties: Record<string, any> = {
    id: { type: 'keyword' },
    name: {
      type: 'text',
      analyzer: getAnalyzer(useIK, 'ik_max_word'),
      fields: { keyword: { type: 'keyword', ignore_above: 256 } },
    },
    brand: {
      type: 'text',
      analyzer: getAnalyzer(useIK, 'ik_max_word'),
      fields: { keyword: { type: 'keyword', ignore_above: 128 } },
    },
    description: {
      type: 'text',
      analyzer: getAnalyzer(useIK, 'ik_max_word'),
    },
    tags: { type: 'keyword' },
    categoryId: { type: 'keyword' },
    categoryName: { type: 'keyword' },
    categoryPath: { type: 'keyword' },
    status: { type: 'keyword' },
    price: { type: 'float' },
    maxPrice: { type: 'float' },
    stock: { type: 'integer' },
    salesCount: { type: 'integer' },
    image: { type: 'keyword' },
    createdAt: { type: 'date' },
    updatedAt: { type: 'date' },
    suggest: { type: 'completion' },
  };

  await es.indices.create({
    index: PRODUCTS_INDEX,
    settings: {
      number_of_shards: 1,
      number_of_replicas: 0,
    },
    mappings: { properties },
  });

  logger.info(`[ES] Index "${PRODUCTS_INDEX}" created successfully`);
}

// ============ 通用 CRUD 操作 ============

/**
 * 创建索引（通用）
 */
export async function createIndex(
  index: string,
  body: { settings?: Record<string, unknown>; mappings?: Record<string, unknown> }
): Promise<void> {
  const es = getESClient();
  const exists = await es.indices.exists({ index });
  if (exists) {
    logger.warn(`[ES] Index "${index}" already exists, skipping creation`);
    return;
  }
  await es.indices.create({
    index,
    settings: body.settings as any,
    mappings: body.mappings as any,
  });
  logger.info(`[ES] Index "${index}" created`);
}

/**
 * 删除索引
 */
export async function deleteIndex(index: string): Promise<void> {
  const es = getESClient();
  const exists = await es.indices.exists({ index });
  if (!exists) {
    logger.warn(`[ES] Index "${index}" does not exist`);
    return;
  }
  await es.indices.delete({ index });
  logger.info(`[ES] Index "${index}" deleted`);
}

/**
 * 索引单个文档
 */
export async function indexDocument<T extends Record<string, unknown>>(
  index: string,
  id: string,
  document: T
): Promise<void> {
  const es = getESClient();
  await es.index({ index, id, document });
}

/**
 * 批量索引文档
 */
export async function bulkIndex<T extends Record<string, unknown>>(
  index: string,
  documents: Array<{ id: string; doc: T }>
): Promise<{ success: number; failed: number }> {
  const es = getESClient();
  const operations = documents.flatMap(({ id, doc }) => [
    { index: { _index: index, _id: id } },
    doc,
  ]);

  const result = await es.bulk({ operations });

  let failed = 0;
  if (result.errors) {
    for (const item of result.items) {
      if (item.index?.error) {
        failed++;
        logger.error(`[ES] Bulk index error: ${JSON.stringify(item.index.error)}`);
      }
    }
  }

  return { success: documents.length - failed, failed };
}

/**
 * 搜索文档
 */
export async function search<T = unknown>(
  index: string,
  query: Record<string, unknown>,
  options?: { from?: number; size?: number; sort?: unknown[]; highlight?: Record<string, unknown> }
): Promise<{
  hits: Array<{ _id: string; _source: T; _score: number | null; highlight?: Record<string, string[]> }>;
  total: number;
}> {
  const es = getESClient();
  const res = await es.search<T>({
    index,
    query,
    from: options?.from,
    size: options?.size,
    sort: options?.sort as any,
    highlight: options?.highlight as any,
  });

  const total = typeof res.hits.total === 'number' ? res.hits.total : res.hits.total?.value ?? 0;
  const hits = res.hits.hits.map((hit) => ({
    _id: hit._id!,
    _source: hit._source!,
    _score: hit._score ?? null,
    highlight: hit.highlight as Record<string, string[]> | undefined,
  }));

  return { hits, total };
}

/**
 * 删除文档
 */
export async function deleteDocument(index: string, id: string): Promise<void> {
  const es = getESClient();
  await es.delete({ index, id, refresh: true });
}

/**
 * 批量删除文档
 */
export async function bulkDelete(index: string, ids: string[]): Promise<void> {
  const es = getESClient();
  const operations = ids.flatMap((id) => [{ delete: { _index: index, _id: id } }]);
  await es.bulk({ operations });
}
