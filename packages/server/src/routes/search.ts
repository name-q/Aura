import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';
import { deleteIndex, ensureIndex, bulkIndex } from '../services/elasticsearch.js';
import { buildESDocument } from '../services/product.service.js';
import { logger } from '../utils/logger.js';

const prisma = new PrismaClient();
const router = Router();

router.use(authenticate);

const PRODUCTS_INDEX = 'aura_products';
const BATCH_SIZE = 100;

/**
 * POST /api/admin/search/reindex
 * 全量重建 ES 索引
 */
router.post('/reindex', async (_req: Request, res: Response) => {
  try {
    // 1. 删除旧索引并重建（确保 Mapping 最新）
    await deleteIndex(PRODUCTS_INDEX);
    await ensureIndex();

    // 2. 分批读取所有 ACTIVE 商品
    let total = 0;
    let indexed = 0;
    let failed = 0;
    let skip = 0;

    const count = await prisma.product.count({
      where: { status: 'ON_SALE' },
    });
    total = count;

    while (skip < count) {
      const products = await prisma.product.findMany({
        where: { status: 'ON_SALE' },
        include: {
          category: { select: { id: true, name: true } },
          skus: true,
          images: { orderBy: { sort: 'asc' } },
        },
        skip,
        take: BATCH_SIZE,
        orderBy: { createdAt: 'asc' },
      });

      if (products.length === 0) break;

      // 构建 ES 文档
      const documents: Array<{ id: string; doc: Record<string, unknown> }> = [];
      for (const product of products) {
        try {
          const doc = await buildESDocument(product);
          documents.push({ id: product.id, doc });
        } catch (err) {
          logger.error(`[Reindex] Failed to build doc for product ${product.id}: ${(err as Error).message}`);
          failed++;
        }
      }

      // 批量写入 ES
      if (documents.length > 0) {
        const result = await bulkIndex(PRODUCTS_INDEX, documents);
        indexed += result.success;
        failed += result.failed;
      }

      skip += BATCH_SIZE;
    }

    logger.info(`[Reindex] Complete: total=${total}, indexed=${indexed}, failed=${failed}`);
    success(res, { total, indexed, failed }, '重建索引完成');
  } catch (e: any) {
    logger.error(`[Reindex] Error: ${e.message}`);
    fail(res, `重建索引失败: ${e.message}`, 500);
  }
});

export default router;
