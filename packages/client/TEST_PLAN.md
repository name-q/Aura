# Aura C 端测试计划

> 版本: 1.0  
> 日期: 2026-05-09  
> 作者: QA Team

---

## 1. 测试范围

### 1.1 页面组件

| 页面 | 路径 | 源文件 |
|------|------|--------|
| Home | `/` | `src/pages/Home/index.tsx` |
| Search | `/search` | `src/pages/Search/index.tsx` |
| ProductDetail | `/product/:id` | `src/pages/ProductDetail/index.tsx` |
| Cart | `/cart` | `src/pages/Cart/index.tsx` |
| Checkout | `/checkout` | `src/pages/Checkout/index.tsx` |
| Account/Dashboard | `/account` | `src/pages/Account/Dashboard.tsx` |
| Account/Profile | `/account/profile` | `src/pages/Account/Profile/index.tsx` |
| Account/Address | `/account/address` | `src/pages/Account/Address/index.tsx` |
| Account/Fund | `/account/fund` | `src/pages/Account/Fund/index.tsx` |
| Account/Recharge | `/account/recharge` | `src/pages/Account/Recharge/index.tsx` |
| Account/RechargeRecords | `/account/recharge-records` | `src/pages/Account/RechargeRecords/index.tsx` |
| Order/Detail | `/order/:id` | `src/pages/Order/Detail/index.tsx` |

### 1.2 服务层

| 模块 | 源文件 | 职责 |
|------|--------|------|
| productService | `src/services/product.ts` | 商品数据获取、搜索、分页、Mock 降级 |
| api interceptors | `src/services/api.ts` | 请求拦截（Token 注入）、响应拦截（数据解包、401 处理） |

### 1.3 状态管理

| Store | 源文件 | 职责 |
|-------|--------|------|
| cartStore | `src/stores/cart.ts` | 购物车 CRUD、数量控制、全选/反选、价格计算 |
| userStore | `src/stores/user.ts` | 用户信息管理、Token 管理、登录/登出 |
| searchStore | `src/stores/search.ts` | 搜索历史/状态管理 |

---

## 2. 测试策略

### 2.1 单元测试（Unit Tests）

**目标**: 验证独立模块的逻辑正确性

| 层级 | 覆盖范围 | 工具 |
|------|----------|------|
| Services | API 调用、数据转换、防御性处理、Mock 降级 | Vitest + MSW |
| Stores | 状态变更、计算属性、持久化恢复、边界校验 | Vitest |
| Utils | 辅助函数（ensureArray、ensurePaginated、ensureObject） | Vitest |

### 2.2 组件测试（Component Tests）

**目标**: 验证页面组件的渲染逻辑和用户交互

| 层级 | 覆盖范围 | 工具 |
|------|----------|------|
| 页面组件 | 正常渲染、Loading 状态、空状态、错误状态 | Vitest + React Testing Library |
| UI 组件 | Props 传递、事件触发、条件渲染 | Vitest + React Testing Library |

### 2.3 集成测试（Integration Tests）

**目标**: 验证核心用户流程的端到端正确性

| 流程 | 覆盖范围 |
|------|----------|
| 购买流程 | 搜索 → 商品详情 → 加入购物车 → 结算 |
| 账户流程 | 登录 → 查看余额 → 充值 → 查看记录 |

### 2.4 手动测试（Manual Tests）

| 类别 | 检查项 |
|------|--------|
| UI 交互 | 动画流畅性、过渡效果、hover/active 反馈 |
| 响应式布局 | 移动端/平板/桌面端适配 |
| 浏览器兼容 | Chrome、Safari、Firefox 最新版 |

---

## 3. 测试用例矩阵

### 3.1 Home 首页

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 正常加载显示 Loading → 渲染热门/新品商品 | 正常流程 | P0 |
| Hero Banner 正确渲染（标题、CTA 按钮） | 正常流程 | P1 |
| 大类精选 Bento Grid 布局正确 | 正常流程 | P1 |
| API 返回空数组时不显示商品区块 | 边界条件 | P0 |
| API 返回 null/undefined 时不崩溃 | 异常处理 | P0 |
| API 超时/网络错误时优雅降级 | 异常处理 | P0 |
| 防御性处理：setHotProducts 前 Array.isArray 校验 | 防御性验证 | P0 |

### 3.2 Search 搜索页

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 关键词搜索正确触发 API 并渲染结果 | 正常流程 | P0 |
| 分页切换正确更新 URL 参数和商品列表 | 正常流程 | P0 |
| 排序切换（综合/最新/价格/销量）正确生效 | 正常流程 | P1 |
| Enter 键触发搜索 | 正常流程 | P1 |
| 搜索无结果时显示空状态 | 边界条件 | P0 |
| 大数据量分页（total > 1000）正确计算页数 | 边界条件 | P2 |
| API 返回异常格式时 items 默认为空数组 | 异常处理 | P0 |
| API 返回 total 非数字时默认为 0 | 异常处理 | P0 |
| 防御性处理：result?.items Array.isArray 校验 | 防御性验证 | P0 |

### 3.3 ProductDetail 商品详情

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 正确渲染商品信息（名称、价格、图片、描述） | 正常流程 | P0 |
| SKU 选择切换价格和库存 | 正常流程 | P0 |
| 加入购物车功能正确 | 正常流程 | P0 |
| 数量选择器边界（最小 1，最大 stock） | 边界条件 | P0 |
| 商品不存在时显示 404/空状态 | 边界条件 | P1 |
| API 返回 null 时不崩溃 | 异常处理 | P0 |
| 商品字段缺失（无 images、无 skus）时安全渲染 | 异常处理 | P0 |
| 防御性处理：ensureObject 解包验证 | 防御性验证 | P0 |

### 3.4 Cart 购物车

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 正确渲染购物车商品列表 | 正常流程 | P0 |
| 修改数量正确更新总价 | 正常流程 | P0 |
| 单选/全选/取消全选功能正确 | 正常流程 | P0 |
| 删除商品后列表更新 | 正常流程 | P0 |
| 空购物车显示空状态引导 | 边界条件 | P0 |
| 数量为 0 或负数时强制为 1 | 边界条件 | P0 |
| items 为 null/非数组时不崩溃（localStorage 损坏） | 异常处理 | P0 |
| 防御性处理：Array.isArray(state.items) 校验 | 防御性验证 | P0 |

### 3.5 Checkout 结算

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 正确显示已选商品和总价 | 正常流程 | P0 |
| 收货地址正确展示 | 正常流程 | P1 |
| 支付方式切换正确 | 正常流程 | P1 |
| 提交订单表单验证 | 正常流程 | P0 |
| 购物车为空时结算页处理 | 边界条件 | P0 |
| items 为非数组时 safeItems 降级为空数组 | 异常处理 | P0 |
| item.price/quantity 为 undefined 时计算不崩溃 | 异常处理 | P0 |
| 防御性处理：safeItems = Array.isArray(items) 校验 | 防御性验证 | P0 |

### 3.6 Account/Dashboard 账户总览

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 正确显示用户信息摘要 | 正常流程 | P0 |
| 导航链接正确跳转 | 正常流程 | P1 |
| 用户未登录时重定向 | 边界条件 | P0 |
| user 为 null 时安全渲染 | 异常处理 | P0 |

### 3.7 Account/Profile 个人资料

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 正确显示用户详细信息 | 正常流程 | P0 |
| 编辑资料表单提交 | 正常流程 | P1 |
| 用户字段为空时显示占位符 | 边界条件 | P1 |
| user 对象字段缺失时不崩溃 | 异常处理 | P0 |

### 3.8 Account/Address 地址管理

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 正确渲染地址列表 | 正常流程 | P0 |
| 新增/编辑/删除地址 | 正常流程 | P0 |
| 设置默认地址 | 正常流程 | P1 |
| 地址列表为空时显示空状态 | 边界条件 | P0 |
| API 返回异常数据时不崩溃 | 异常处理 | P0 |

### 3.9 Account/Fund 资金管理

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 正确显示账户余额 | 正常流程 | P0 |
| 最近交易列表正确渲染 | 正常流程 | P1 |
| 充值/充值记录链接正确 | 正常流程 | P1 |
| 交易金额正负号样式区分 | 正常流程 | P2 |
| 余额为 0 时正确显示 | 边界条件 | P1 |

### 3.10 Account/Recharge 充值

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 充值金额输入和提交 | 正常流程 | P0 |
| 金额校验（最小值、最大值） | 边界条件 | P0 |
| 非数字输入处理 | 异常处理 | P1 |

### 3.11 Account/RechargeRecords 充值记录

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 正确渲染充值记录列表 | 正常流程 | P0 |
| 状态标签正确显示（待审核/已通过/已拒绝） | 正常流程 | P1 |
| 记录为空时显示空状态 | 边界条件 | P0 |
| API 返回异常数据时不崩溃 | 异常处理 | P0 |

### 3.12 Order/Detail 订单详情

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| 正确渲染订单状态和信息 | 正常流程 | P0 |
| 商品清单和金额正确 | 正常流程 | P0 |
| 物流信息正确展示 | 正常流程 | P1 |
| 订单不存在时处理 | 边界条件 | P1 |
| 订单字段缺失时安全渲染 | 异常处理 | P0 |

### 3.13 Services 层

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| API 正常返回数组时直接透传 | 正常流程 | P0 |
| API 返回 `{ data: [...] }` 包装格式时正确解包 | 正常流程 | P0 |
| API 返回 `{ items: [...] }` 包装格式时正确解包 | 正常流程 | P0 |
| API 返回 null/undefined 时返回空数组 | 异常处理 | P0 |
| API 网络错误时降级到 Mock 数据 | 异常处理 | P0 |
| ensureArray 处理各种异常输入 | 防御性验证 | P0 |
| ensurePaginated 处理各种异常输入 | 防御性验证 | P0 |
| ensureObject 处理各种异常输入 | 防御性验证 | P0 |
| 请求拦截器正确注入 Token | 正常流程 | P0 |
| 响应拦截器正确解包 `{ code, data }` 格式 | 正常流程 | P0 |
| 401 响应时清除 Token 并跳转登录 | 异常处理 | P0 |

### 3.14 Stores 层

| 测试点 | 类型 | 优先级 |
|--------|------|--------|
| cartStore: addItem 新增/合并/库存上限 | 正常流程 | P0 |
| cartStore: removeItem 删除指定商品 | 正常流程 | P0 |
| cartStore: updateQuantity 最小值为 1 | 边界条件 | P0 |
| cartStore: toggleCheck/toggleCheckAll | 正常流程 | P0 |
| cartStore: totalPrice 只计算已选商品 | 正常流程 | P0 |
| cartStore: items 为非数组时防御性处理 | 异常处理 | P0 |
| cartStore: onRehydrateStorage 数据校验 | 防御性验证 | P0 |
| userStore: setUser 校验参数有效性 | 正常流程 | P0 |
| userStore: setToken 校验非空字符串 | 边界条件 | P0 |
| userStore: logout 清除 Token 和用户信息 | 正常流程 | P0 |
| userStore: onRehydrateStorage 数据校验 | 防御性验证 | P0 |

---

## 4. 验收标准

### 4.1 自动化验收

| 检查项 | 命令 | 通过标准 |
|--------|------|----------|
| 所有测试通过 | `npx vitest run` | 0 failures |
| TypeScript 编译 | `npx tsc --noEmit` | 0 errors |
| 测试覆盖率 | `npx vitest run --coverage` | Services ≥ 80%, Stores ≥ 90% |

### 4.2 防御性处理验收

| 检查项 | 验证方式 |
|--------|----------|
| 所有页面在 API 返回 null 时不崩溃 | 组件测试 mock API 返回 null |
| 所有页面在 API 返回异常格式时不崩溃 | 组件测试 mock API 返回 `{ unexpected: true }` |
| 所有数组操作前有 Array.isArray 校验 | 代码审查 + 单元测试 |
| 所有可选字段访问使用 `?.` 或默认值 | 代码审查 |
| localStorage 数据损坏时 Store 正常初始化 | Store 测试 onRehydrateStorage |

### 4.3 质量门禁

- [ ] `npx vitest run` — 所有测试通过
- [ ] `npx tsc --noEmit` — TypeScript 编译零错误
- [ ] 无 `console.error` 输出（测试运行期间）
- [ ] 所有页面在 API 返回异常数据时不崩溃
- [ ] 防御性处理覆盖所有数据消费点

---

## 5. 测试文件清单

| 测试文件 | 覆盖模块 |
|----------|----------|
| `src/services/__tests__/api.test.ts` | API 拦截器 |
| `src/services/__tests__/product.test.ts` | 商品服务 |
| `src/stores/__tests__/cart.test.ts` | 购物车 Store |
| `src/stores/__tests__/user.test.ts` | 用户 Store |
| `src/pages/__tests__/Home.test.tsx` | 首页 |
| `src/pages/__tests__/Search.test.tsx` | 搜索页 |
| `src/pages/__tests__/ProductDetail.test.tsx` | 商品详情页 |
| `src/pages/__tests__/Cart.test.tsx` | 购物车页 |
| `src/__tests__/integration/purchase-flow.test.tsx` | 购买流程集成测试 |

---

## 6. 技术栈

| 工具 | 版本 | 用途 |
|------|------|------|
| Vitest | ^4.1.5 | 测试运行器 |
| React Testing Library | ^16.3.2 | 组件测试 |
| MSW | ^2.14.5 | API Mock |
| jsdom | ^24.1.3 | DOM 环境 |
| @testing-library/user-event | ^14.6.1 | 用户交互模拟 |

---

## 7. 风险与注意事项

1. **Mock 数据依赖**: 当前 productService 在 API 失败时降级到内置 Mock 数据，测试需覆盖两种路径
2. **Zustand persist**: Store 使用 localStorage 持久化，测试需验证 rehydrate 时的数据校验逻辑
3. **路由依赖**: 页面组件依赖 react-router-dom，测试需用 MemoryRouter 包裹
4. **异步状态**: 页面组件有 Loading → Loaded 状态转换，测试需用 waitFor 等待
