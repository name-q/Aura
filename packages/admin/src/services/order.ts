import request from './request';

export interface Order {
  id: string;
  orderNo: string;
  userId: string;
  enterpriseId: string;
  totalAmount: string;
  status: string;
  addressSnapshot: any;
  remark?: string;
  paidAt?: string;
  shippedAt?: string;
  completedAt?: string;
  createdAt: string;
  enterprise: { id: string; name: string };
  user: { id: string; realName: string; username: string };
  items: OrderItem[];
  shipment?: { company: string; trackingNo: string };
  refund?: { amount: string; reason: string; status: string };
}

export interface OrderItem {
  id: string;
  productName: string;
  specsSnapshot: any;
  price: string;
  quantity: number;
  image?: string;
}

export function getOrders(params: any) {
  return request.get('/orders', { params });
}

export function getOrder(id: string) {
  return request.get(`/orders/${id}`);
}

export function shipOrder(id: string, data: { company: string; trackingNo: string }) {
  return request.post(`/orders/${id}/ship`, data);
}

export function handleRefund(id: string, data: { action: 'approve' | 'reject'; remark?: string }) {
  return request.post(`/orders/${id}/refund`, data);
}
