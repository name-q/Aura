#!/bin/bash
# Aura 一键启动开发环境
# 用法: ./dev.sh [all|server|admin|client]
# 默认启动全部服务

set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

# 颜色
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}🚀 Aura 开发环境启动${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

MODE=${1:-all}

# 确保 Docker 服务运行
echo -e "${CYAN}🐳 启动 Docker 服务 (PostgreSQL, Redis, ES, Kafka)...${NC}"
docker compose up -d
echo -e "${GREEN}✅ Docker 服务已启动${NC}"
echo ""

cleanup() {
  echo -e "\n${YELLOW}⏹  正在停止所有服务...${NC}"
  kill $(jobs -p) 2>/dev/null
  wait 2>/dev/null
  echo -e "${GREEN}✅ 已停止${NC}"
  exit 0
}

trap cleanup SIGINT SIGTERM

start_server() {
  echo -e "${CYAN}📦 Server${NC}  → http://localhost:3080"
  pnpm dev:server &
}

start_admin() {
  echo -e "${CYAN}🖥  Admin${NC}   → http://localhost:5677"
  pnpm dev:admin &
}

start_client() {
  echo -e "${CYAN}🛒 Client${NC}  → http://localhost:5678"
  pnpm dev:client &
}

case $MODE in
  server)
    start_server
    ;;
  admin)
    start_admin
    ;;
  client)
    start_client
    ;;
  all)
    start_server
    start_admin
    start_client
    echo ""
    echo -e "${GREEN}全部服务已启动！${NC}"
    echo -e "  Server:  http://localhost:3080"
    echo -e "  Admin:   http://localhost:5677"
    echo -e "  Client:  http://localhost:5678"
    echo -e "  Kibana:  http://localhost:5601"
    echo ""
    echo -e "${YELLOW}按 Ctrl+C 停止所有服务${NC}"
    ;;
  *)
    echo "用法: ./dev.sh [all|server|admin|client]"
    exit 1
    ;;
esac

wait
