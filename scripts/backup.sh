#!/bin/bash
# ============================================
# PostgreSQL 自动备份脚本
# 使用 docker exec 调用 pg_dump 备份数据库
# ============================================

set -euo pipefail

# 配置
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="${PROJECT_DIR}/backups"

DB_NAME="${POSTGRES_DB:-aura}"
DB_USER="${POSTGRES_USER:-postgres}"
CONTAINER_SERVICE="postgres"
RETENTION_DAYS=3

# 自动检测 compose 文件
if [ -f "${PROJECT_DIR}/docker-compose.production.yml" ] && docker compose -f "${PROJECT_DIR}/docker-compose.production.yml" ps -q "$CONTAINER_SERVICE" 2>/dev/null | grep -q .; then
  COMPOSE_FILE="${PROJECT_DIR}/docker-compose.production.yml"
elif [ -f "${PROJECT_DIR}/docker-compose.yml" ]; then
  COMPOSE_FILE="${PROJECT_DIR}/docker-compose.yml"
else
  echo "[ERROR] 未找到 docker-compose 文件"
  exit 1
fi

# 日期
DATE=$(date +%Y-%m-%d)
BACKUP_FILE="${DB_NAME}_${DATE}.sql.gz"

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log_info() { echo -e "${GREEN}[INFO]${NC} $(date '+%Y-%m-%d %H:%M:%S') $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $(date '+%Y-%m-%d %H:%M:%S') $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $(date '+%Y-%m-%d %H:%M:%S') $1"; }

# 创建备份目录
mkdir -p "$BACKUP_DIR"

# 获取容器 ID
CONTAINER_ID=$(docker compose -f "$COMPOSE_FILE" ps -q "$CONTAINER_SERVICE" 2>/dev/null)
if [ -z "$CONTAINER_ID" ]; then
  log_error "无法找到 PostgreSQL 容器，请确保服务正在运行"
  exit 1
fi

# 执行备份
log_info "开始备份数据库: ${DB_NAME}"
log_info "备份文件: ${BACKUP_DIR}/${BACKUP_FILE}"
log_info "使用配置: $(basename $COMPOSE_FILE)"

docker exec "$CONTAINER_ID" pg_dump -U "$DB_USER" -d "$DB_NAME" --clean --if-exists | gzip > "${BACKUP_DIR}/${BACKUP_FILE}"

if [ $? -eq 0 ] && [ -s "${BACKUP_DIR}/${BACKUP_FILE}" ]; then
  FILESIZE=$(du -h "${BACKUP_DIR}/${BACKUP_FILE}" | cut -f1)
  log_info "备份成功! 文件大小: ${FILESIZE}"
else
  log_error "备份失败!"
  rm -f "${BACKUP_DIR}/${BACKUP_FILE}"
  exit 1
fi

# 清理过期备份
log_info "清理 ${RETENTION_DAYS} 天前的备份文件..."
find "$BACKUP_DIR" -name "${DB_NAME}_*.sql.gz" -mtime +${RETENTION_DAYS} -print -delete | while read f; do
  log_info "已删除: $(basename $f)"
done

# 列出当前备份
log_info "当前备份列表:"
ls -lh "$BACKUP_DIR"/${DB_NAME}_*.sql.gz 2>/dev/null | awk '{print "  "$9" ("$5")"}'

log_info "备份任务完成"
