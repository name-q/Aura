import api from './api';

export interface CreateOrderParams {
  addressId: string;
  cartItemIds: string[];
  remark?: string;
  paymentMethod?: 'balance' | 'bank_transfer';
}

export interface OrderItem {
  id: string;
  skuId: string;
  productName: string;
  specsSnapshot: Record<string, string>;
  price: string;
  quantity: number;
  image: string | null;
  unit?: string;
}

export interface ShipmentData {
  id: string;
  company: string;
  trackingNo: string;
  createdAt: string;
  tracks?: Array<{ time: string; content: string }>;
}

export interface RefundData {
  id: string;
  status: string;
  reason: string;
  amount: string;
  remark?: string | null;
  previousStatus?: string | null;
  createdAt: string;
  updatedAt?: string;
  processedAt?: string | null;
}

export interface OrderData {
  id: string;
  orderNo: string;
  status: string;
  totalAmount: string;
  paymentMethod: string | null;
  paymentVoucher: string | null;
  items: OrderItem[];
  addressSnapshot: Record<string, string>;
  remark: string | null;
  createdAt: string;
  paidAt?: string | null;
  completedAt?: string | null;
  shipment?: ShipmentData | null;
  refunds?: RefundData[];
  refund?: RefundData | null; // deprecated, computed
  hasPendingRefund?: boolean;
  hasInvoice?: boolean;
}

export interface OrderListResponse {
  list: OrderData[];
  total: number;
}

/**
 * 安全提取分页数据
 */
function ensureOrderList(res: unknown): OrderListResponse {
  if (res && typeof res === 'object') {
    const obj = res as Record<string, unknown>;
    const list = Array.isArray(obj.list) ? obj.list :
                 Array.isArray(obj.items) ? obj.items :
                 Array.isArray(obj.data) ? obj.data :
                 Array.isArray(res) ? res : [];
    const total = typeof obj.total === 'number' ? obj.total : list.length;
    return { list: list as OrderData[], total };
  }
  if (Array.isArray(res)) {
    return { list: res as OrderData[], total: res.length };
  }
  return { list: [], total: 0 };
}

export const orderService = {
  /** 创建订单（从购物车结算） */
  create: async (params: CreateOrderParams): Promise<OrderData> => {
    const res = await api.post('/client/orders', params);
    return res as unknown as OrderData;
  },

  /** 获取订单列表 */
  getList: async (params?: { page?: number; pageSize?: number; status?: string }): Promise<OrderListResponse> => {
    const res = await api.get('/client/orders', { params });
    return ensureOrderList(res);
  },

  /** 获取订单列表（别名，兼容其他页面） */
  getOrders: async (params?: { page?: number; pageSize?: number; status?: string }): Promise<OrderListResponse> => {
    const res = await api.get('/client/orders', { params });
    return ensureOrderList(res);
  },

  /** 获取订单详情 */
  getDetail: async (id: string): Promise<OrderData> => {
    const res = await api.get(`/client/orders/${id}`);
    return res as unknown as OrderData;
  },

  /** 获取订单详情（别名） */
  getOrderDetail: async (id: string): Promise<OrderData> => {
    const res = await api.get(`/client/orders/${id}`);
    return res as unknown as OrderData;
  },

  /** 取消订单 */
  cancel: async (id: string): Promise<void> => {
    await api.post(`/client/orders/${id}/cancel`);
  },

  /** 取消订单（别名） */
  cancelOrder: async (id: string): Promise<void> => {
    await api.post(`/client/orders/${id}/cancel`);
  },

  /** 确认收货 */
  confirm: async (id: string): Promise<void> => {
    await api.post(`/client/orders/${id}/confirm`);
  },

  /** 确认收货（别名） */
  confirmOrder: async (id: string): Promise<void> => {
    await api.post(`/client/orders/${id}/confirm`);
  },

  /** 申请退款 */
  /** 撤销退款申请 */
  cancelRefund: async (id: string): Promise<void> => {
    await api.post(`/client/orders/${id}/refund/cancel`);
  },
  refundOrder: async (id: string, params: { reason: string; amount?: number }): Promise<void> => {
    await api.post(`/client/orders/${id}/refund`, params);
  },

  /** 上传支付凭证 */
  uploadVoucher: async (orderId: string, file: File): Promise<{ url: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('orderId', orderId);
    const res = await api.post('/client/orders/upload-voucher', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res as unknown as { url: string };
  },

  /** 再次购买 - 将订单商品重新加入购物车 */
  rebuyOrder: async (id: string): Promise<void> => {
    const order = await orderService.getDetail(id);
    if (!order || !order.items?.length) return;
    for (const item of order.items) {
      await api.post('/client/cart', {
        skuId: item.skuId,
        quantity: item.quantity,
      });
    }
  },

  /** 获取订单统计 */
  getOrderStats: async (): Promise<Record<string, number>> => {
    try {
      const res = await api.get('/client/orders/stats');
      if (res && typeof res === 'object' && !Array.isArray(res)) {
        return res as unknown as Record<string, number>;
      }
      return {};
    } catch {
      return {};
    }
  },
};
