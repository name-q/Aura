# Aura 灵光 - 变更日志

## [0.2.0] - 2026-05-09

### Added
- Docker Compose 环境 (PostgreSQL 16 + Redis 7)
- Prisma 数据库迁移 + 种子数据
  - 管理员: admin / admin123
  - 企业客户: customer / customer123
  - 5 个商品分类 + 系统配置
- 后端 API 完整实现
  - `GET/POST /api/products` 商品 CRUD + 批量上下架
  - `GET/POST /api/categories` 分类 CRUD + 树结构
  - `GET /api/orders` 订单列表/详情/发货/退款
  - `GET/POST /api/enterprises` 企业 CRUD + 审核
  - `GET /api/finance/recharge` 充值审核
  - `GET /api/finance/balance-records` 余额流水
  - `GET /api/dashboard/stats` 工作台统计
  - `POST /api/upload/image` 文件上传
- 前端页面实现
  - Dashboard 工作台 (6 项统计 + 最近订单)
  - 商品列表 (搜索/筛选/批量操作/分页)
  - 商品新增/编辑 (表单/SKU 规格/图片上传)
  - 分类管理 (CRUD 弹窗)
  - 订单管理 (列表/发货弹窗/退款操作/详情弹窗)
  - 企业客户 (列表/新增/编辑/审核)
- 路由懒加载 + Suspense

## [0.1.0] - 2026-05-09

### Added
- 项目初始化 (pnpm workspace monorepo)
- PRD 文档、架构文档、设计规范文档
- 后端框架 (Express 5 + TypeScript + Prisma)
- 前端框架 (Vite + React 18 + Ant Design 5 + Less)
- 认证模块 (JWT 登录/Token 验证/修改密码)
- 登录页 + 侧边栏布局 + 路由守卫

## [0.3.0] - 2026-05-09

### Added - C端 404 页面补齐 + Logo 集成
- Logo 集成: Header 和 Footer 使用 logo_218x218.png 图片
- 订单列表页 `/account/orders` - 完整订单列表 + 状态筛选 + 操作按钮
- 发票管理页 `/account/invoice` - 开票信息 + 开票记录 + 申请开票弹窗
- 安全设置页 `/account/security` - 修改密码 + 手机/邮箱绑定 + 登录记录
- 企业档案页 `/account/company` - 企业信息 + 资质证照 + 对公账户
- 采购单页面 `/purchase` - 采购单列表 + 状态筛选 + 统计卡片
- AI 导购页面 `/ai-guide` - 即将上线占位页 + 功能预览
- 静态信息页面组件 - 支持 /privacy, /terms, /about, /careers, /contact, /disclaimer, /support, /logistics, /help/returns, /help/faq, /help/guide
- 路由配置更新: 注册所有新页面路由，消除全部 404 链接

### Fixed
- Footer 品牌区域从纯文字改为 Logo 图片 + 文字组合
- 移除 account 子路由中的占位 div，替换为完整页面组件
