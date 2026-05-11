import request from './request';

export function getDashboardStats() {
  return request.get('/dashboard/stats');
}

export function getRecentOrders() {
  return request.get('/dashboard/recent-orders');
}

export function getOrderTrend() {
  return request.get('/dashboard/order-trend');
}

export function getTopProducts() {
  return request.get('/dashboard/top-products');
}
