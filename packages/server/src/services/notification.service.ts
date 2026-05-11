import { PrismaClient, NotificationType, TargetType } from '@prisma/client';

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
   * 创建通知
   */
  static async createNotification(data: CreateNotificationData) {
    return prisma.notification.create({ data });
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
