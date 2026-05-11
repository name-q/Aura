import request from './request';

export interface InventoryItem {
  id: string;
  productId: string;
  productName: string;
  productImage: string | null;
  specs: Record<string, string>;
  barcode: string | null;
  stock: number;
  threshold: number;
  isLow: boolean;
  price: number;
}

export interface StockLog {
  id: string;
  skuId: string;
  type: 'IN' | 'OUT' | 'ADJUST';
  quantity: number;
  stockAfter: number;
  remark: string;
  operatorId: string;
  createdAt: string;
  sku: {
    specs: Record<string, string>;
    product: { name: string };
  };
}

export function getInventory(params?: { page?: number; pageSize?: number; keyword?: string; lowStock?: boolean }) {
  return request.get('/inventory', { params });
}

export function stockIn(data: { skuId: string; quantity: number; remark?: string }) {
  return request.post('/inventory/in', data);
}

export function stockOut(data: { skuId: string; quantity: number; remark?: string }) {
  return request.post('/inventory/out', data);
}

export function getStockLogs(params?: { page?: number; pageSize?: number; skuId?: string }) {
  return request.get('/inventory/logs', { params });
}

export function updateThreshold(threshold: number) {
  return request.put('/inventory/threshold', { threshold });
}
