import { Router, Request, Response } from 'express';
import { pageConfigService } from '../../services/pageConfig.service.js';
import { success, fail } from '../../utils/response.js';

const router = Router();

// GET /api/client/page-config/home — 获取已发布的首页配置
router.get('/home', async (_req: Request, res: Response) => {
  try {
    const config = await pageConfigService.getPublishedHome();
    if (!config) {
      // 没有已发布配置时返回空 modules
      return success(res, { modules: [] });
    }
    success(res, config);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
