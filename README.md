# Aura

Aura · 灵光 — Evolving enterprise procurement from workflows to intelligence.

一站式企业集采商城系统，支持多企业管理、商品管理、订单流程、财务对账、发票管理等功能。

## 技术栈

| 模块 | 技术 |
|------|------|
| Server | Express 5 + TypeScript + Prisma + PostgreSQL + Redis |
| Admin | React 18 + Vite + Ant Design 5 + Less |
| Client | React 18 + Vite + TailwindCSS + Zustand |
| 工程化 | pnpm workspace monorepo |

## 快速开始

### 环境要求

- Node.js >= 20
- pnpm >= 9
- Docker & Docker Compose
- PostgreSQL 16 (通过 Docker)
- Redis 7 (通过 Docker)

### 1. 克隆项目

```bash
git clone https://github.com/name-q/Aura.git
cd Aura
pnpm install
```

### 2. 启动基础设施

```bash
docker compose up -d
```

这会启动 PostgreSQL (端口 5433) 和 Redis (端口 6380)。

### 3. 配置环境变量

```bash
cp packages/server/.env.example packages/server/.env
# 按需修改 .env 中的配置
```

### 4. 初始化数据库

```bash
cd packages/server
pnpm db:generate
pnpm db:push
```

### 5. 启动开发服务

```bash
# 项目根目录
./dev.sh all      # 启动所有服务
./dev.sh server   # 仅启动后端
./dev.sh admin    # 仅启动管理后台
./dev.sh client   # 仅启动C端
```

服务端口：
- Server: http://localhost:3080
- Admin: http://localhost:5174
- Client: http://localhost:5173

### 6. 首次部署初始化

首次启动后，访问 Admin 后台 (http://localhost:5174)，系统会自动跳转到 Setup 页面：

1. 设置超级管理员的用户名和密码
2. 初始化完成后自动登录
3. 系统会创建锁文件防止重复初始化

> **密码重置**：如需重新初始化，删除 `packages/server/data/.setup.lock` 文件后重启服务即可。

## 项目结构

```
Aura/
├── packages/
│   ├── server/          # 后端 API 服务
│   │   ├── src/
│   │   │   ├── routes/  # 路由层
│   │   │   ├── services/# 业务逻辑
│   │   │   ├── middlewares/
│   │   │   ├── config/
│   │   │   └── utils/
│   │   ├── prisma/      # 数据库 Schema & 迁移
│   │   └── data/        # 运行时数据（锁文件等，不进 git）
│   ├── admin/           # 管理后台 SPA
│   └── client/          # C端商城 SPA
├── docker/              # Docker 配置
├── docker-compose.yml
└── dev.sh               # 开发启动脚本
```

## 部署

### Docker 部署（推荐）

```bash
# 构建
pnpm --filter @aura/server build
pnpm --filter @aura/admin build
pnpm --filter @aura/client build

# 生产环境变量
export DATABASE_URL=postgresql://user:pass@host:5432/aura
export REDIS_URL=redis://host:6379
export JWT_SECRET=your-secure-secret
export NODE_ENV=production

# 启动
node packages/server/dist/app.js
```

### 初始化机制说明

- **首次部署**：系统检测到无锁文件，Admin 自动跳转到 Setup 页面引导创建超级管理员
- **锁文件路径**：`packages/server/data/.setup.lock`
- **重置方式**：删除锁文件后重启服务即可重新进入 Setup 流程
- **安全性**：初始化 API 会在锁文件存在时拒绝所有请求，无法被恶意调用

## License

Aura Community Edition is licensed under the GNU Affero General Public License v3.0.
