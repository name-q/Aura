import { PrismaClient, NotificationType, TargetType } from '@prisma/client';
import { sseManager } from './sse.js';

const prisma = new PrismaClient();

export interface CreateNotificationData {
  type: NotificationType;
  title: string;
  content: string;
  link?: string;
  targetType: TargetType;
  targetId?: string;
  relatedId?: string;
}

export class NotificationService {
  /**
   * 创建通知并通过 SSE 实时推送
   */
  static async createNotification(data: CreateNotificationData) {
    const notification = await prisma.notification.create({ data });

    // SSE 实时推送
    const payload = {
      id: notification.id,
      type: notification.type,
      title: notification.title,
      content: notification.content,
      link: notification.link,
      isRead: false,
      createdAt: notification.createdAt.toISOString(),
    };

    if (data.targetType === 'ADMIN') {
      sseManager.sendToAdmin('notification', payload);
    } else if (data.targetType === 'USER' && data.targetId) {
      sseManager.sendToUser(data.targetId, 'notification', payload);
    }

    return notification;
  }

  /**
   * 快捷创建管理员通知
   */
  static async createAdminNotification(
    type: NotificationType,
    title: string,
    content: string,
    link?: string,
    relatedId?: string
  ) {
    return this.createNotification({
      type,
      title,
      content,
      link,
      targetType: 'ADMIN',
      relatedId,
    });
  }

  /**
   * 快捷创建用户通知
   */
  static async createUserNotification(
    userId: string,
    type: NotificationType,
    title: string,
    content: string,
    link?: string,
    relatedId?: string
  ) {
    return this.createNotification({
      type,
      title,
      content,
      link,
      targetType: 'USER',
      targetId: userId,
      relatedId,
    });
  }
}
