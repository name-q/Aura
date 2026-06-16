# Aura

Aura · 灵光 — Evolving enterprise procurement from workflows to intelligence.

供应链集采商城系统，面向企业采购场景。后台可视化装修首页、管理商品/分类/订单/发票/售后，支持自配送物流。内置 AI 导购，买家通过对话即可搜索和推荐商品。

核心能力：

- **可视化店铺装修** — 拖拽式配置首页，组件化布局，实时预览
- **AI 智能导购** — 大模型 + Elasticsearch，对话式商品搜索与推荐
- **全链路交易** — 商品管理、购物车、下单结算、物流配送、售后退款
- **财务与开票** — 订单对账、电子发票申请与管理
- **企业级权限** — 多角色权限控制、企业资质管理
- **一键部署** — Docker 单镜像，docker-compose 拉起即用

## 技术栈

| 模块 | 技术 |
|------|------|
| Server | Express 5 + TypeScript + Prisma + PostgreSQL + Redis + Elasticsearch + Kafka |
| Admin | React 18 + Vite + Ant Design 5 + Less |
| Client | React 18 + Vite + TailwindCSS + Zustand |
| 工程化 | pnpm workspace monorepo |
| 部署 | Docker 单镜像 + docker-compose 一键部署 |

## 快速开始（开发）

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

## Docker 一键部署（生产）

### 前置条件

- Docker >= 20.10
- Docker Compose >= 2.0
- 至少 4GB 可用内存（Elasticsearch 需要 512MB+）

### 部署步骤

```bash
# 1. 克隆项目
git clone https://github.com/name-q/Aura.git
cd Aura

# 2. 复制并编辑环境变量
cp .env.example .env
# 务必修改 JWT_SECRET 和 POSTGRES_PASSWORD

# 3. 一键启动所有服务
docker compose -f docker-compose.production.yml up -d

# 4. 查看日志确认启动成功
docker compose -f docker-compose.production.yml logs -f app
```

### 首次访问

- **C端商城**：`http://your-host:3080/`
- **管理后台**：`http://your-host:3080/admin/`
- 首次访问 Admin 会自动跳转到 Setup 页面，设置超级管理员账号

### 环境变量说明

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `APP_PORT` | 3080 | 对外映射端口 |
| `JWT_SECRET` | - | JWT 签名密钥，**生产必须修改** |
| `CORS_ORIGINS` | * | 允许的跨域来源 |
| `POSTGRES_DB` | aura | 数据库名 |
| `POSTGRES_USER` | postgres | 数据库用户 |
| `POSTGRES_PASSWORD` | postgres | 数据库密码，**生产必须修改** |
| `OSS_*` | - | 可选，阿里云 OSS 配置 |
| `SMS_*` | - | 可选，阿里云 SMS 配置 |
| `AI_*` | - | 可选，AI 导购配置 |

### 数据备份

所有数据存储在 Docker volumes 中：

```bash
# 查看 volumes
docker volume ls | grep aura

# 备份 PostgreSQL
docker compose -f docker-compose.production.yml exec postgres pg_dump -U postgres aura > backup.sql

# 恢复 PostgreSQL
cat backup.sql | docker compose -f docker-compose.production.yml exec -T postgres psql -U postgres aura
```

### Docker 镜像

镜像已发布到 Docker Hub，可直接拉取：

```bash
docker pull nameq/aura:latest
```

`docker-compose.production.yml` 默认使用此镜像，无需本地构建即可部署。如需本地构建可执行：

```bash
docker compose -f docker-compose.production.yml build
```

### 更新部署

```bash
# 拉取最新镜像并重启
docker compose -f docker-compose.production.yml pull app
docker compose -f docker-compose.production.yml up -d

# 或从源码重新构建
git pull
docker compose -f docker-compose.production.yml up -d --build
```
### 1Panel 兼容

本方案使用单端口（3080）对外，在 1Panel 中只需：
1. 将 `docker-compose.production.yml` 导入为应用
2. 配置反向代理，将域名指向 `localhost:3080`
3. 所有路径（/、/admin/、/api/）都由同一端口处理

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
├── docker/              # Docker 配置（ES 自定义镜像）
├── Dockerfile           # 生产多阶段构建
├── docker-compose.yml   # 开发环境
├── docker-compose.production.yml  # 生产环境
├── .env.example         # 环境变量模板
└── dev.sh               # 开发启动脚本
```

## 初始化机制说明

- **首次部署**：系统检测到无锁文件，Admin 自动跳转到 Setup 页面引导创建超级管理员
- **锁文件路径**：`packages/server/data/.setup.lock`（Docker 中为 `/app/data/.setup.lock`）
- **重置方式**：删除锁文件后重启服务即可重新进入 Setup 流程
- **安全性**：初始化 API 会在锁文件存在时拒绝所有请求，无法被恶意调用

## License

Aura Community Edition is licensed under the GNU Affero General Public License v3.0.
