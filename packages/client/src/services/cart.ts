import api from './api';

export interface CartItemResponse {
  id: string;
  productId: string;
  skuId: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    status: string;
    image: string;
  };
  sku: {
    id: string;
    specs: Record<string, string>;
    price: string;
    stock: number;
    status: boolean;
  };
  subtotal: string;
}

/**
 * 安全提取数组数据
 */
function ensureArray<T>(res: unknown): T[] {
  if (Array.isArray(res)) return res;
  if (res && typeof res === 'object') {
    const obj = res as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data;
    if (Array.isArray(obj.items)) return obj.items;
  }
  return [];
}

export const cartService = {
  /** 获取购物车列表 */
  getList: async (): Promise<CartItemResponse[]> => {
    const res = await api.get('/client/cart');
    return ensureArray<CartItemResponse>(res);
  },

  /** 添加商品到购物车 */
  add: async (params: { productId: string; skuId: string; quantity: number }): Promise<void> => {
    await api.post('/client/cart', params);
  },

  /** 更新数量 */
  updateQuantity: async (id: string, quantity: number): Promise<void> => {
    await api.put(`/client/cart/${id}`, { quantity });
  },

  /** 删除单项 */
  remove: async (id: string): Promise<void> => {
    await api.delete(`/client/cart/${id}`);
  },

  /** 清空购物车 */
  clear: async (): Promise<void> => {
    await api.delete('/client/cart/clear');
  },
};
