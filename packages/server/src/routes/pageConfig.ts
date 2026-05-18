import { Router, Request, Response } from 'express';
import { pageConfigService } from '../services/pageConfig.service.js';
import { validateService } from '../services/validate.service.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { success, fail, paginated } from '../utils/response.js';

const router = Router();

router.use(authenticate);

// 列表
router.get('/', authorize('decoration:view'), async (req: Request, res: Response) => {
  try {
    const { page, pageSize, status, keyword } = req.query;
    const result = await pageConfigService.list({
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      status: status as any,
      keyword: keyword as string,
    });
    paginated(res, result.list, result.total, result.page, result.pageSize);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 详情
router.get('/:id', authorize('decoration:view'), async (req: Request, res: Response) => {
  try {
    const config = await pageConfigService.getById(req.params.id);
    if (!config) {
      return fail(res, '页面配置不存在', 404);
    }
    success(res, config);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 创建
router.post('/', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const { name, modules } = req.body;
    if (!name) {
      return fail(res, '名称不能为空');
    }
    const config = await pageConfigService.create({ name, modules });
    success(res, config, '创建成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 更新（保存草稿）
router.put('/:id', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const { name, modules } = req.body;
    const config = await pageConfigService.update(req.params.id, { name, modules });
    success(res, config, '保存成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 发布
router.post('/:id/publish', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const operator = (req as any).user?.realName || (req as any).user?.username || 'system';
    const config = await pageConfigService.publish(req.params.id, operator);
    success(res, config, '发布成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 引用完整性校验
router.post('/:id/validate', authorize('decoration:view'), async (req: Request, res: Response) => {
  try {
    const result = await validateService.validatePageConfig(req.params.id);
    success(res, result);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 版本列表
router.get('/:id/versions', authorize('decoration:view'), async (req: Request, res: Response) => {
  try {
    const { page, pageSize } = req.query;
    const result = await pageConfigService.getVersions(
      req.params.id,
      page ? Number(page) : undefined,
      pageSize ? Number(pageSize) : undefined
    );
    paginated(res, result.list, result.total, result.page, result.pageSize);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// 恢复版本
router.post('/:id/versions/:vid/restore', authorize('decoration:edit'), async (req: Request, res: Response) => {
  try {
    const config = await pageConfigService.restoreVersion(req.params.id, req.params.vid);
    success(res, config, '恢复成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
