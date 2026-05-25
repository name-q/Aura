import { Response } from 'express';
import { logger } from '../utils/logger.js';

/**
 * SSE 连接管理器
 * 管理 Admin 和 Client 的 SSE 连接，支持按 targetType + targetId 推送
 */

interface SSEClient {
  id: string;
  res: Response;
  targetType: 'ADMIN' | 'USER';
  targetId?: string; // USER 类型时为 userId
}

class SSEManager {
  private clients: Map<string, SSEClient> = new Map();

  /**
   * 注册一个 SSE 连接
   */
  addClient(client: SSEClient): void {
    this.clients.set(client.id, client);
    logger.debug(`[SSE] Client connected: ${client.id} (${client.targetType}:${client.targetId || 'all'}), total: ${this.clients.size}`);
  }

  /**
   * 移除 SSE 连接
   */
  removeClient(id: string): void {
    this.clients.delete(id);
    logger.debug(`[SSE] Client disconnected: ${id}, total: ${this.clients.size}`);
  }

  /**
   * 向指定目标推送事件
   * - targetType=ADMIN: 推送给所有 Admin 连接
   * - targetType=USER + targetId: 推送给指定用户
   */
  send(targetType: 'ADMIN' | 'USER', targetId: string | null, event: string, data: unknown): void {
    let sent = 0;
    for (const client of this.clients.values()) {
      if (client.targetType !== targetType) continue;
      if (targetType === 'USER' && client.targetId !== targetId) continue;

      try {
        client.res.write(`event: ${event}\n`);
        client.res.write(`data: ${JSON.stringify(data)}\n\n`);
        sent++;
      } catch (err) {
        // 连接已断开，清理
        logger.debug(`[SSE] Write failed for ${client.id}, removing`);
        this.removeClient(client.id);
      }
    }
    if (sent > 0) {
      logger.debug(`[SSE] Sent "${event}" to ${sent} ${targetType} client(s)`);
    }
  }

  /**
   * 向所有 Admin 推送
   */
  sendToAdmin(event: string, data: unknown): void {
    this.send('ADMIN', null, event, data);
  }

  /**
   * 向指定用户推送
   */
  sendToUser(userId: string, event: string, data: unknown): void {
    this.send('USER', userId, event, data);
  }

  /**
   * 广播给所有连接
   */
  broadcast(event: string, data: unknown): void {
    for (const client of this.clients.values()) {
      try {
        client.res.write(`event: ${event}\n`);
        client.res.write(`data: ${JSON.stringify(data)}\n\n`);
      } catch {
        this.removeClient(client.id);
      }
    }
  }

  /**
   * 获取当前连接数
   */
  getClientCount(): { admin: number; user: number; total: number } {
    let admin = 0;
    let user = 0;
    for (const client of this.clients.values()) {
      if (client.targetType === 'ADMIN') admin++;
      else user++;
    }
    return { admin, user, total: this.clients.size };
  }
}

// 全局单例
export const sseManager = new SSEManager();
