import { Router, Request, Response } from 'express';
import { settingService } from '../services/setting.service.js';
import { authenticate } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';

const router = Router();

router.use(authenticate);

// GET /api/settings - 获取所有系统配置
router.get('/', async (req: Request, res: Response) => {
  try {
    const group = req.query.group as string | undefined;
    if (group) {
      const settings = await settingService.getByGroup(group);
      return success(res, settings);
    }
    const settings = await settingService.getAll();
    success(res, settings);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/settings/register-banner - 获取注册页配置（Banner+文案）
router.get("/register-banner", async (_req: Request, res: Response) => {
  try {
    const value = await settingService.get("site:register:banner");
    if (value) {
      try {
        const parsed = JSON.parse(value);
        success(res, parsed);
      } catch {
        // 兼容旧数据（纯URL字符串）
        success(res, { url: value, title: "", subtitle: "" });
      }
    } else {
      success(res, { url: "", title: "", subtitle: "" });
    }
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});
// PUT /api/settings/register-banner - 更新注册页配置（Banner+文案）
router.put("/register-banner", async (req: Request, res: Response) => {
  try {
    const { url, title, subtitle } = req.body;
    const config = JSON.stringify({ url: url || "", title: title || "", subtitle: subtitle || "" });
    await settingService.batchUpdate([
      { key: "site:register:banner", value: config, group: "site" },
    ]);
    success(res, { url: url || "", title: title || "", subtitle: subtitle || "" }, "更新成功");
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/settings/logo - 获取 Logo 配置
router.get("/logo", async (_req: Request, res: Response) => {
  try {
    const value = await settingService.get("site:logo");
    success(res, { url: value || "" });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/settings/logo - 更新 Logo 配置
router.put("/logo", async (req: Request, res: Response) => {
  try {
    const { url } = req.body;
    await settingService.batchUpdate([
      { key: "site:logo", value: url || "", group: "site" },
    ]);
    success(res, { url: url || "" }, "Logo 更新成功");
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/settings/brand - 获取品牌信息（Logo + 商城名称），供后台顶部展示
router.get("/brand", async (_req: Request, res: Response) => {
  try {
    const [logo, siteName] = await Promise.all([
      settingService.get("site:logo"),
      settingService.get("siteName"),
    ]);
    success(res, { logo: logo || "", siteName: siteName || "" });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/settings/:key - 获取单个配置
router.get('/:key', async (req: Request, res: Response) => {
  try {
    const value = await settingService.get(req.params.key as string);
    if (value === null) return fail(res, '配置项不存在', 404, 404);
    success(res, { key: req.params.key, value });
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// PUT /api/settings - 批量更新配置
router.put('/', async (req: Request, res: Response) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return fail(res, '请提供配置项列表');
    }

    // 校验每个 item 必须有 key 和 value
    for (const item of items) {
      if (!item.key || item.value === undefined) {
        return fail(res, `配置项格式错误: 每项需包含 key 和 value`);
      }
    }

    const result = await settingService.batchUpdate(items);
    success(res, result, '更新成功');
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

export default router;
