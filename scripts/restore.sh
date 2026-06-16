#!/bin/bash
# ============================================
# PostgreSQL 数据库恢复脚本
# 从备份文件恢复数据库
# ============================================

set -euo pipefail

# 配置
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="${PROJECT_DIR}/backups"

DB_NAME="${POSTGRES_DB:-aura}"
DB_USER="${POSTGRES_USER:-postgres}"
CONTAINER_SERVICE="postgres"

# 自动检测 compose 文件
if [ -f "${PROJECT_DIR}/docker-compose.production.yml" ] && docker compose -f "${PROJECT_DIR}/docker-compose.production.yml" ps -q "$CONTAINER_SERVICE" 2>/dev/null | grep -q .; then
  COMPOSE_FILE="${PROJECT_DIR}/docker-compose.production.yml"
elif [ -f "${PROJECT_DIR}/docker-compose.yml" ]; then
  COMPOSE_FILE="${PROJECT_DIR}/docker-compose.yml"
else
  echo "[ERROR] 未找到 docker-compose 文件"
  exit 1
fi

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log_info() { echo -e "${GREEN}[INFO]${NC} $(date '+%Y-%m-%d %H:%M:%S') $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $(date '+%Y-%m-%d %H:%M:%S') $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $(date '+%Y-%m-%d %H:%M:%S') $1"; }

# 使用说明
usage() {
  echo "用法: $0 <备份文件路径>"
  echo ""
  echo "示例:"
  echo "  $0 ./backups/aura_2026-06-16.sql.gz"
  echo "  $0 backups/aura_2026-06-16.sql.gz"
  echo ""
  echo "可用备份文件:"
  if ls "$BACKUP_DIR"/${DB_NAME}_*.sql.gz 1>/dev/null 2>&1; then
    ls -lh "$BACKUP_DIR"/${DB_NAME}_*.sql.gz | awk '{print "  "$9" ("$5", "$6" "$7")"}'
  else
    echo "  (无备份文件)"
  fi
  exit 1
}

# 检查参数
if [ $# -eq 0 ]; then
  usage
fi

BACKUP_FILE="$1"

# 支持相对路径
if [[ ! "$BACKUP_FILE" = /* ]]; then
  BACKUP_FILE="${PROJECT_DIR}/${BACKUP_FILE}"
fi

# 检查文件存在
if [ ! -f "$BACKUP_FILE" ]; then
  log_error "备份文件不存在: $BACKUP_FILE"
  usage
fi

# 获取容器 ID
CONTAINER_ID=$(docker compose -f "$COMPOSE_FILE" ps -q "$CONTAINER_SERVICE" 2>/dev/null)
if [ -z "$CONTAINER_ID" ]; then
  log_error "无法找到 PostgreSQL 容器，请确保服务正在运行"
  exit 1
fi

# 确认操作（如果是交互模式）
if [ -t 0 ]; then
  log_warn "即将恢复数据库 '${DB_NAME}' !"
  log_warn "备份文件: ${BACKUP_FILE}"
  log_warn "这将覆盖当前数据库中的所有数据!"
  echo ""
  read -p "确认恢复? (yes/no): " CONFIRM
  if [ "$CONFIRM" != "yes" ]; then
    log_info "已取消恢复操作"
    exit 0
  fi
fi

# 执行恢复
log_info "开始恢复数据库: ${DB_NAME}"
log_info "从文件: $(basename $BACKUP_FILE)"
log_info "使用配置: $(basename $COMPOSE_FILE)"

# 断开其他连接
docker exec "$CONTAINER_ID" psql -U "$DB_USER" -d postgres -c "
SELECT pg_terminate_backend(pg_stat_activity.pid)
FROM pg_stat_activity
WHERE pg_stat_activity.datname = '${DB_NAME}'
AND pid <> pg_backend_pid();" 2>/dev/null || true

# 解压并恢复
gunzip -c "$BACKUP_FILE" | docker exec -i "$CONTAINER_ID" psql -U "$DB_USER" -d "$DB_NAME" --single-transaction 2>&1 | tail -5

if [ ${PIPESTATUS[1]} -eq 0 ]; then
  log_info "数据库恢复成功!"
else
  log_error "数据库恢复过程中可能出现错误，请检查上方输出"
  exit 1
fi

log_info "恢复任务完成"
