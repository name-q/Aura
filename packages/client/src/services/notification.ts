import api from './api';

export type NotificationType =
  | 'ORDER'
  | 'INVENTORY'
  | 'RECHARGE'
  | 'ENTERPRISE'
  | 'REFUND'
  | 'SYSTEM';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  content: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationListResponse {
  list: NotificationItem[];
  total: number;
}

export interface GetNotificationsParams {
  page?: number;
  pageSize?: number;
  type?: string; // supports comma-separated: ORDER,REFUND
}

/**
 * 安全提取分页数据
 */
function ensureNotificationList(res: unknown): NotificationListResponse {
  if (res && typeof res === 'object') {
    const obj = res as Record<string, unknown>;
    const list = Array.isArray(obj.list)
      ? obj.list
      : Array.isArray(obj.items)
        ? obj.items
        : Array.isArray(obj.data)
          ? obj.data
          : Array.isArray(res)
            ? res
            : [];
    const total = typeof obj.total === 'number' ? obj.total : list.length;
    return { list: list as NotificationItem[], total };
  }
  if (Array.isArray(res)) {
    return { list: res as NotificationItem[], total: res.length };
  }
  return { list: [], total: 0 };
}

export const notificationService = {
  /** 获取通知列表 */
  getNotifications: async (params: GetNotificationsParams): Promise<NotificationListResponse> => {
    const res = await api.get('/client/notifications', { params });
    return ensureNotificationList(res);
  },

  /** 获取未读数 */
  getUnreadCount: async (): Promise<{ count: number }> => {
    const res = await api.get('/client/notifications/unread-count');
    const data = res as unknown as Record<string, unknown>;
    if (data && typeof data.count === 'number') {
      return { count: data.count };
    }
    return { count: 0 };
  },

  /** 标记单条为已读 */
  markAsRead: async (id: string): Promise<void> => {
    await api.put(`/client/notifications/${id}/read`);
  },

  /** 全部标记为已读 */
  markAllAsRead: async (): Promise<void> => {
    await api.put('/client/notifications/read-all');
  },
};
