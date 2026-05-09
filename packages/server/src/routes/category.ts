import { Router, Request, Response } from 'express';
import { categoryService } from '../services/category.service.js';
import { authenticate } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';

const router = Router();

router.use(authenticate);

// 分类列表（平铺）
router.get('/', async (_req: Request, res: Response) => {
  try {
    const categories = await categoryService.list();
    success(res, categories);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 分类树
router.get('/tree', async (_req: Request, res: Response) => {
  try {
    const tree = await categoryService.tree();
    success(res, tree);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 创建分类
router.post('/', async (req: Request, res: Response) => {
  try {
    const category = await categoryService.create(req.body);
    success(res, category, '创建成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 更新分类
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const category = await categoryService.update(req.params.id as string, req.body);
    success(res, category, '更新成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 删除分类
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await categoryService.delete(req.params.id as string);
    success(res, null, '删除成功');
  } catch (e: any) {
    fail(res, e.message, 400);
  }
});

export default router;
