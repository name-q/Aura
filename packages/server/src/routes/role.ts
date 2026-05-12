import { Router, Request, Response } from 'express';
import { roleService } from '../services/role.service.js';
import { authenticate } from '../middlewares/auth.js';
import { success, fail } from '../utils/response.js';

const router = Router();

router.use(authenticate);

/** 权限定义列表 */
export const PERMISSIONS = [
  { code: 'dashboard:view', name: '仪表盘查看', module: 'dashboard' },
  { code: 'product:view', name: '商品查看', module: 'product' },
  { code: 'product:create', name: '商品创建', module: 'product' },
  { code: 'product:edit', name: '商品编辑', module: 'product' },
  { code: 'product:delete', name: '商品删除', module: 'product' },
  { code: 'category:view', name: '分类查看', module: 'category' },
  { code: 'category:create', name: '分类创建', module: 'category' },
  { code: 'category:edit', name: '分类编辑', module: 'category' },
  { code: 'category:delete', name: '分类删除', module: 'category' },
  { code: 'inventory:view', name: '库存查看', module: 'inventory' },
  { code: 'inventory:edit', name: '库存操作', module: 'inventory' },
  { code: 'order:view', name: '订单查看', module: 'order' },
  { code: 'order:edit', name: '订单编辑', module: 'order' },
  { code: 'order:ship', name: '订单发货', module: 'order' },
  { code: 'order:refund', name: '退款处理', module: 'order' },
  { code: 'enterprise:view', name: '企业查看', module: 'enterprise' },
  { code: 'enterprise:audit', name: '企业审核', module: 'enterprise' },
  { code: 'enterprise:edit', name: '企业编辑', module: 'enterprise' },
  { code: 'finance:view', name: '财务查看', module: 'finance' },
  { code: 'finance:recharge', name: '充值审核', module: 'finance' },
  { code: 'finance:invoice', name: '发票管理', module: 'finance' },
  { code: 'invoice:view', name: '发票列表查看', module: 'invoice' },
  { code: 'invoice:audit', name: '发票审核', module: 'invoice' },
  { code: 'invoice:edit', name: '发票信息修改', module: 'invoice' },
  { code: 'invoice:upload', name: '发票文件上传/删除', module: 'invoice' },
  { code: 'user:view', name: '用户查看', module: 'user' },
  { code: 'user:create', name: '用户创建', module: 'user' },
  { code: 'user:edit', name: '用户编辑', module: 'user' },
  { code: 'user:delete', name: '用户删除', module: 'user' },
  { code: 'role:view', name: '角色查看', module: 'role' },
  { code: 'role:create', name: '角色创建', module: 'role' },
  { code: 'role:edit', name: '角色编辑', module: 'role' },
  { code: 'role:delete', name: '角色删除', module: 'role' },
  { code: 'setting:view', name: '系统设置查看', module: 'setting' },
  { code: 'setting:edit', name: '系统设置编辑', module: 'setting' },
];

// GET /api/roles/permissions - 权限列表
router.get('/permissions', (_req: Request, res: Response) => {
  // 按 module 分组返回
  const grouped = PERMISSIONS.reduce<Record<string, { key: string; label: string; group: string }[]>>((acc, p) => {
    if (!acc[p.module]) acc[p.module] = [];
    acc[p.module].push({ key: p.code, label: p.name, group: p.module });
    return acc;
  }, {});

  // 扁平化为数组
  const result = Object.values(grouped).flat();
  success(res, result);
});

// GET /api/roles - 角色列表
router.get('/', async (_req: Request, res: Response) => {
  try {
    const roles = await roleService.list();
    const result = roles.map((role) => ({
      ...role,
      permissions: typeof role.permissions === 'string'
        ? JSON.parse(role.permissions as string)
        : role.permissions,
    }));
    success(res, result);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// GET /api/roles/:id - 角色详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const role = await roleService.getById(req.params.id as string);
    if (!role) return fail(res, '角色不存在', 404, 404);

    const result = {
      ...role,
      permissions: typeof role.permissions === 'string'
        ? JSON.parse(role.permissions as string)
        : role.permissions,
    };
    success(res, result);
  } catch (e: any) {
    fail(res, e.message, 500);
  }
});

// POST /api/roles - 创建角色
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, description, permissions } = req.body;
    if (!name) return fail(res, '角色名称不能为空');

    const role = await roleService.create({ name, description, permissions });
    success(res, role, '创建成功');
  } catch (e: any) {
    if (e.code === 'P2002') return fail(res, '角色名称已存在');
    fail(res, e.message, 500);
  }
});

// PUT /api/roles/:id - 更新角色
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { name, description, permissions } = req.body;
    const role = await roleService.update(req.params.id as string, {
      name,
      description,
      permissions,
    });
    success(res, role, '更新成功');
  } catch (e: any) {
    if (e.code === 'P2002') return fail(res, '角色名称已存在');
    fail(res, e.message, 400);
  }
});

// DELETE /api/roles/:id - 删除角色
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await roleService.delete(req.params.id as string);
    success(res, null, '删除成功');
  } catch (e: any) {
    fail(res, e.message, 400);
  }
});

export default router;
