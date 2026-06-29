import { Router, Request, Response } from 'express';
import { productService, createImportDraft, type ImportDraftDto } from '../services/product.service.js';
import { getProducer, TOPICS } from '../services/kafka.js';
import { logger } from '../utils/logger.js';
import { authenticate } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';

const router = Router();

router.use(authenticate);

// 商品列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const { page, pageSize, keyword, categoryId, status, imageTransferStatus, sourcePlatform } = req.query;
    const result = await productService.list({
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      keyword: keyword as string,
      categoryId: categoryId as string,
      status: status as any,
      imageTransferStatus: imageTransferStatus as string,
      sourcePlatform: sourcePlatform as string,
    });
    success(res, result);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 导入草稿（浏览器插件提交）
router.post('/import-draft', async (req: Request, res: Response) => {
  try {
    const { title, images, price, variants, description, source, sourceUrl, categoryId, unit, minOrder, stock } = req.body;

    if (!title || typeof title !== 'string') return fail(res, 'title 为必填项', 400);
    if (!images || !Array.isArray(images) || images.length === 0) return fail(res, 'images 为必填项且不能为空', 400);
    if (price === undefined || typeof price !== 'number' || price < 0) return fail(res, 'price 为必填项且必须为非负数', 400);
    if (!source || !['jd', 'taobao', 'tmall'].includes(source)) return fail(res, 'source 必须为 jd/taobao/tmall', 400);
    if (!sourceUrl || typeof sourceUrl !== 'string') return fail(res, 'sourceUrl 为必填项', 400);

    const dto: ImportDraftDto = { title, images, price, variants, description, source, sourceUrl, categoryId, unit, minOrder, stock };

    // 判断图片是否已经是 OSS URL（扩展端已完成转存）
    const allImagesOnOss = images.every((url: string) => url.includes('aliyuncs.com') || url.startsWith('/'));
    if (allImagesOnOss) {
      dto.imageTransferStatus = 'completed';
    }

    const product = await createImportDraft(dto);

    // 仅当图片还需要转存时才发送 Kafka 事件
    if (!allImagesOnOss) {
      try {
        const producer = getProducer();
        await producer.send(TOPICS.PRODUCT_EVENTS, [
          { key: product.id, value: { action: 'IMPORT_IMAGES', productId: product.id } },
        ]);
        logger.info(`[ImportDraft] Image transfer event sent for product ${product.id}`);
      } catch (kafkaErr) {
        logger.error(`[ImportDraft] Failed to send Kafka event: ${(kafkaErr as Error).message}`);
      }
    }

    const transferStatus = allImagesOnOss ? 'completed' : 'pending';
    success(res, { id: product.id, name: product.name, status: product.status, imageTransferStatus: transferStatus }, '草稿创建成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});
// 商品详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const product = await productService.getById(req.params.id as string);
    if (!product) {
      fail(res, '商品不存在', 404);
      return;
    }
    success(res, product);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 创建商品
router.post('/', async (req: Request, res: Response) => {
  try {
    const product = await productService.create(req.body);
    success(res, product, '创建成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 更新商品
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const product = await productService.update(req.params.id as string, req.body);
    success(res, product, '更新成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 删除商品
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await productService.delete(req.params.id as string);
    success(res, null, '删除成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 重试图片转存
router.post('/:id/retry-transfer', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const product = await productService.getById(id);
    if (!product) return fail(res, '商品不存在', 404);
    if (!product.sourceUrl) return fail(res, '非导入商品，无需转存', 400);

    // 发送图片转存事件
    const producer = getProducer();
    await producer.send(TOPICS.PRODUCT_EVENTS, [
      { key: id, value: { action: 'IMPORT_IMAGES', productId: id } },
    ]);

    success(res, null, '已重新提交图片转存任务');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});
// 批量上下架
router.post('/batch-status', async (req: Request, res: Response) => {
  try {
    const { ids, status } = req.body;
    await productService.batchUpdateStatus(ids, status);
    success(res, null, '操作成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 更新 SKU 税率
router.put('/:id/skus/:skuId', async (req: Request, res: Response) => {
  try {
    const { id, skuId } = req.params;
    const { taxRate } = req.body;

    if (taxRate === undefined || typeof taxRate !== 'number' || taxRate < 0 || taxRate > 100) {
      return fail(res, '税率必须为 0-100 的整数');
    }

    const sku = await productService.updateSkuTaxRate(id, skuId, taxRate);
    if (!sku) {
      return fail(res, 'SKU 不存在', 404);
    }

    success(res, sku, '税率更新成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
