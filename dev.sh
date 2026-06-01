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

# 等待 Kafka 就绪并初始化 Topics
echo -e "${CYAN}📨 检查 Kafka Topics...${NC}"
MAX_RETRIES=10
RETRY=0
until docker exec aura-kafka bash -c "/opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list" &>/dev/null; do
  RETRY=$((RETRY + 1))
  if [ $RETRY -ge $MAX_RETRIES ]; then
    echo -e "${YELLOW}⚠️  Kafka 未就绪，跳过 Topics 初始化（服务启动后会自动重试）${NC}"
    break
  fi
  sleep 1
done

if [ $RETRY -lt $MAX_RETRIES ]; then
  cd packages/server
  npx tsx scripts/setup-kafka-topics.ts 2>/dev/null && echo -e "${GREEN}✅ Kafka Topics 就绪${NC}" || echo -e "${YELLOW}⚠️  Kafka Topics 初始化失败，不影响启动${NC}"
  cd "$PROJECT_DIR"
fi
echo ""

# 检查 ES 索引是否有数据，为空则自动同步
echo -e "${CYAN}🔍 检查 ES 商品索引...${NC}"
ES_COUNT=$(curl -s "http://localhost:9200/aura_products/_count" 2>/dev/null | grep -o '"count":[0-9]*' | grep -o '[0-9]*' || echo "0")
if [ "$ES_COUNT" = "0" ] || [ -z "$ES_COUNT" ]; then
  echo -e "${YELLOW}⚠️  ES 索引为空，执行全量同步...${NC}"
  cd packages/server
  DATABASE_URL="postgresql://postgres:postgres@localhost:5433/aura_shop" npx tsx scripts/sync-products-to-es.ts 2>/dev/null && echo -e "${GREEN}✅ ES 商品数据同步完成${NC}" || echo -e "${YELLOW}⚠️  ES 同步失败，不影响启动${NC}"
  cd "$PROJECT_DIR"
else
  echo -e "${GREEN}✅ ES 索引已有 ${ES_COUNT} 条数据${NC}"
fi
echo ""

cleanup() {
  echo -e "\n${YELLOW}⏹  正在停止所有服务...${NC}"
  kill $(jobs -p) 2>/dev/null
  wait 2>/dev/null
  echo -e "${GREEN}✅ 已停止${NC}"
  exit 0
}

trap cleanup SIGINT SIGTERM

# 等待端口就绪
wait_for_port() {
  local port=$1
  local max_wait=$2
  local waited=0
  while ! lsof -i :$port -sTCP:LISTEN &>/dev/null; do
    sleep 0.5
    waited=$((waited + 1))
    if [ $waited -ge $((max_wait * 2)) ]; then
      echo -e "${YELLOW}⚠️  端口 $port 等待超时，继续启动${NC}"
      return 1
    fi
  done
  return 0
}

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
    echo -e "${CYAN}⏳ 等待 Server 就绪...${NC}"
    wait_for_port 3080 15
    echo -e "${GREEN}✅ Server 已就绪${NC}"
    echo ""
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
