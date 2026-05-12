import { Router, Request, Response } from 'express';
import { productService } from '../services/product.service.js';
import { authenticate } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';

const router = Router();

router.use(authenticate);

// 商品列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const { page, pageSize, keyword, categoryId, status } = req.query;
    const result = await productService.list({
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      keyword: keyword as string,
      categoryId: categoryId as string,
      status: status as any,
    });
    success(res, result);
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
