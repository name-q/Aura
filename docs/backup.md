# 数据库备份与恢复

## 概述

PostgreSQL 数据库自动备份系统，每天凌晨 3 点自动备份，保留最近 3 天的备份文件。

## 备份文件位置

```
./backups/
├── aura_2026-06-14.sql.gz
├── aura_2026-06-15.sql.gz
└── aura_2026-06-16.sql.gz
```

命名规则: `{数据库名}_{日期}.sql.gz`

## 自动备份

生产环境通过 `backup` 容器 (alpine + crond) 自动执行：
- **时间**: 每天凌晨 3:00 (UTC+8 需根据服务器时区确认)
- **保留策略**: 最近 3 天
- **日志**: 容器内 `/var/log/backup.log`

查看备份日志:
```bash
docker compose -f docker-compose.production.yml logs backup
```

## 常用操作

### 查看备份列表

```bash
ls -lh backups/
```

### 手动触发备份

生产环境 (容器内执行):
```bash
docker compose -f docker-compose.production.yml exec backup /usr/local/bin/backup.sh
```

本地开发环境 (宿主机执行):
```bash
./scripts/backup.sh
```

### 恢复备份

```bash
./scripts/restore.sh ./backups/aura_2026-06-16.sql.gz
```

脚本会:
1. 断开数据库其他连接
2. 在单事务中恢复数据
3. 确认恢复结果

> ⚠️ 恢复操作会覆盖当前数据库所有数据，请谨慎操作！

## 生产环境部署

`backup` 服务已集成在 `docker-compose.production.yml` 中，随其他服务一起启动:

```bash
docker compose -f docker-compose.production.yml up -d
```

备份文件存储在宿主机 `./backups/` 目录，不在 Docker volume 中，方便直接访问和下载。

## 故障排查

| 问题 | 解决方案 |
|------|----------|
| 备份文件为空 | 检查 PostgreSQL 容器是否健康: `docker compose ps` |
| 恢复失败 | 确认备份文件完整: `gunzip -t backups/xxx.sql.gz` |
| Cron 未执行 | 检查容器状态: `docker compose logs backup` |
| 磁盘空间不足 | 手动清理: `find backups/ -mtime +1 -delete` |
