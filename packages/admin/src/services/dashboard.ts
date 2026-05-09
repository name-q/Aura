import request from './request';

export function getDashboardStats() {
  return request.get('/dashboard/stats');
}

export function getRecentOrders() {
  return request.get('/dashboard/recent-orders');
}
