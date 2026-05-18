import { Router, Request, Response } from 'express';
import { templateService } from '../services/template.service.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { success, fail, paginated } from '../utils/response.js';

const router = Router();

router.use(authenticate);

// 模板列表
router.get('/', authorize('decoration:view'), async (req: Request, res: Response) => {
  try {
    const { page, pageSize, keyword } = req.query;
    const result = await templateService.list({
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      keyword: keyword as string,
    });
    paginated(res, result.list, result.total, result.page, result.pageSize);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 模板详情
router.get('/:id', authorize('decoration:view'), async (req: Request, res: Response) => {
  try {
    const template = await templateService.getById(req.params.id);
    if (!template) {
      return fail(res, '模板不存在', 404);
    }
    success(res, template);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 创建模板（从当前装修配置保存）
router.post('/', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const { name, description, thumbnail, modules } = req.body;
    if (!name) {
      return fail(res, '模板名称不能为空');
    }
    if (!modules || !Array.isArray(modules)) {
      return fail(res, '模块配置不能为空');
    }
    const template = await templateService.create({ name, description, thumbnail, modules });
    success(res, template, '模板创建成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 更新模板信息
router.put('/:id', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const { name, description, thumbnail } = req.body;
    const template = await templateService.update(req.params.id, { name, description, thumbnail });
    success(res, template, '更新成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 删除模板
router.delete('/:id', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    await templateService.delete(req.params.id);
    success(res, null, '删除成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 应用模板
router.post('/:id/apply', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const result = await templateService.apply(req.params.id);
    success(res, result, '模板应用成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 复制模板
router.post('/:id/duplicate', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const result = await templateService.duplicate(req.params.id);
    success(res, result, '复制成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
