import request from './request';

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
  type?: NotificationType;
}

export function getNotifications(params: GetNotificationsParams) {
  return request.get('/notifications', { params });
}

export function getUnreadCount() {
  return request.get('/notifications/unread-count');
}

export function markAsRead(id: string) {
  return request.put(`/notifications/${id}/read`);
}

export function markAllAsRead() {
  return request.put('/notifications/read-all');
}
