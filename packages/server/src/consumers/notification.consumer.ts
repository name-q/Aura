import { BaseConsumer, type ConsumeMessage, TOPICS } from '../services/kafka.js';
import { NotificationService } from '../services/notification.service.js';
import { sseManager } from '../services/sse.js';
import { logger } from '../utils/logger.js';
import type { OrderEvent, OrderEventAction } from '../services/order-event.service.js';
import type { NotificationType } from '@prisma/client';

/**
 * 通知 Consumer
 * 消费 aura.order.events，创建通知并通过 SSE 实时推送
 */

interface NotificationTemplate {
  adminTitle: string;
  adminContent: (e: OrderEvent) => string;
  adminLink?: (e: OrderEvent) => string;
  userTitle?: string;
  userContent?: (e: OrderEvent) => string;
  userLink?: string | ((e: OrderEvent) => string);
  type: NotificationType;
}

const ORDER_NOTIFICATION_MAP: Partial<Record<OrderEventAction, NotificationTemplate>> = {
  CREATED: {
    type: 'ORDER',
    adminTitle: '新订单待处理',
    adminContent: (e) => `订单号 ${e.orderNo}，金额 ¥${e.totalAmount || ''}`,
    adminLink: (e) => `/orders/${e.orderId}`,
  },
  VOUCHER_UPLOADED: {
    type: 'ORDER',
    adminTitle: '转账凭证待审核',
    adminContent: (e) => `订单 ${e.orderNo} 已上传转账凭证，请及时审核`,
    adminLink: (e) => `/orders/${e.orderId}`,
  },
  SHIPPED: {
    type: 'ORDER',
    adminTitle: '订单已发货',
    adminContent: (e) => `订单 ${e.orderNo} 已发货`,
    adminLink: (e) => `/orders/${e.orderId}`,
    userTitle: '您的订单已发货',
    userContent: (e) => `订单 ${e.orderNo} 已发货，请注意查收`,
    userLink: (e) => `/account/orders/${e.orderId}`,
  },
  PAID: {
    type: 'ORDER',
    adminTitle: '订单已支付',
    adminContent: (e) => `订单 ${e.orderNo} 已完成支付`,
    adminLink: (e) => `/orders/${e.orderId}`,
    userTitle: '支付成功',
    userContent: (e) => `订单 ${e.orderNo} 支付成功，商家将尽快发货`,
    userLink: (e) => `/account/orders/${e.orderId}`,
  },
  VOUCHER_REJECTED: {
    type: 'ORDER',
    userTitle: '转账凭证被驳回',
    userContent: (e) => `订单 ${e.orderNo} 转账凭证审核未通过${e.extra?.remark ? '，原因：' + e.extra.remark : ''}，请重新上传`,
    userLink: (e) => `/account/orders/${e.orderId}`,
    adminTitle: '凭证已驳回',
    adminContent: (e) => `订单 ${e.orderNo} 转账凭证已驳回`,
    adminLink: (e) => `/orders/${e.orderId}`,
  },
  COMPLETED: {
    type: 'ORDER',
    adminTitle: '订单已完成',
    adminContent: (e) => `订单 ${e.orderNo} 已确认收货`,
    adminLink: (e) => `/orders/${e.orderId}`,
    userTitle: '订单已完成',
    userContent: (e) => `订单 ${e.orderNo} 已确认收货`,
    userLink: (e) => `/account/orders/${e.orderId}`,
  },
  CANCELLED: {
    type: 'ORDER',
    adminTitle: '订单已取消',
    adminContent: (e) => `订单 ${e.orderNo} 已被取消`,
    adminLink: (e) => `/orders/${e.orderId}`,
    userTitle: '订单已取消',
    userContent: (e) => `订单 ${e.orderNo} 已取消`,
    userLink: (e) => `/account/orders/${e.orderId}`,
  },
  REFUND_REQUESTED: {
    type: 'REFUND',
    adminTitle: '退款申请待处理',
    adminContent: (e) => `订单 ${e.orderNo} 申请退款，请及时处理`,
    adminLink: (e) => `/orders/${e.orderId}`,
  },
  REFUND_APPROVED: {
    type: 'REFUND',
    adminTitle: '退款已通过',
    adminContent: (e) => `订单 ${e.orderNo} 退款已通过`,
    adminLink: (e) => `/orders/${e.orderId}`,
    userTitle: '退款已通过',
    userContent: (e) => `订单 ${e.orderNo} 退款已通过，金额已退回账户余额`,
    userLink: (e) => `/account/orders/${e.orderId}`,
  },
  REFUND_REJECTED: {
    type: 'REFUND',
    adminTitle: '退款已拒绝',
    adminContent: (e) => `订单 ${e.orderNo} 退款申请已拒绝`,
    adminLink: (e) => `/orders/${e.orderId}`,
    userTitle: '退款被拒绝',
    userContent: (e) => `订单 ${e.orderNo} 退款申请被拒绝${e.extra?.remark ? '，原因：' + e.extra.remark : ''}`,
    userLink: (e) => `/account/orders/${e.orderId}`,
  },
};

export class NotificationConsumer extends BaseConsumer {
  constructor() {
    super('notification', [TOPICS.ORDER_EVENTS]);
  }

  async handle(message: ConsumeMessage): Promise<void> {
    const event = message.value as OrderEvent;
    if (!event || !event.action || !event.orderId) {
      logger.warn('[NotificationConsumer] Invalid message, skipping');
      return;
    }

    const template = ORDER_NOTIFICATION_MAP[event.action];
    if (!template) {
      logger.debug(`[NotificationConsumer] No template for action: ${event.action}`);
      return;
    }

    // 创建 Admin 通知
    if (template.adminTitle) {
      try {
        const notification = await NotificationService.createAdminNotification(
          template.type,
          template.adminTitle,
          template.adminContent(event),
          template.adminLink?.(event),
          event.orderId
        );

        // SSE 实时推送给 Admin
        sseManager.sendToAdmin('notification', {
          id: notification.id,
          type: notification.type,
          title: notification.title,
          content: notification.content,
          link: notification.link,
          isRead: false,
          createdAt: notification.createdAt.toISOString(),
        });
      } catch (err) {
        logger.error(`[NotificationConsumer] Failed to create admin notification: ${(err as Error).message}`);
      }
    }

    // 创建 User 通知
    if (template.userTitle && template.userContent) {
      try {
        const notification = await NotificationService.createUserNotification(
          event.userId,
          template.type,
          template.userTitle,
          template.userContent(event),
          typeof template.userLink === "function" ? template.userLink(event) : template.userLink,
          event.orderId
        );

        // SSE 实时推送给指定用户
        sseManager.sendToUser(event.userId, 'notification', {
          id: notification.id,
          type: notification.type,
          title: notification.title,
          content: notification.content,
          link: notification.link,
          isRead: false,
          createdAt: notification.createdAt.toISOString(),
        });
      } catch (err) {
        logger.error(`[NotificationConsumer] Failed to create user notification: ${(err as Error).message}`);
      }
    }

    logger.info(`[NotificationConsumer] Processed ${event.action} for order ${event.orderNo}`);
  }
}
