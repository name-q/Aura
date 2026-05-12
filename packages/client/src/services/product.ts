import api from './api';
import type { Product, PaginatedResult, SearchParams, Category, Banner } from '@/types';

/**
 * 安全提取数组数据
 * 处理可能的格式：数组、{ data: [] }、{ items: [] }、null/undefined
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

/**
 * 安全提取分页数据
 */
function ensurePaginated<T>(res: unknown): PaginatedResult<T> {
  if (res && typeof res === 'object') {
    const obj = res as Record<string, unknown>;
    return {
      items: Array.isArray(obj.items) ? obj.items : Array.isArray(obj.data) ? obj.data : [],
      total: typeof obj.total === 'number' ? obj.total : 0,
      page: typeof obj.page === 'number' ? obj.page : 1,
      pageSize: typeof obj.pageSize === 'number' ? obj.pageSize : 12,
      totalPages: typeof obj.totalPages === 'number' ? obj.totalPages : 1,
    };
  }
  return { items: [], total: 0, page: 1, pageSize: 12, totalPages: 1 };
}

/**
 * 安全提取对象数据
 */
function ensureObject<T>(res: unknown): T | null {
  if (res && typeof res === 'object' && !Array.isArray(res)) {
    const obj = res as Record<string, unknown>;
    if ('data' in obj && obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
      return obj.data as T;
    }
    return res as T;
  }
  return null;
}

// Service functions - 对接后端真实 API
export const productService = {
  getBanners: async (): Promise<Banner[]> => {
    const res = await api.get('/client/banners');
    return ensureArray<Banner>(res);
  },

  getCategories: async (): Promise<Category[]> => {
    const res = await api.get('/client/products/categories');
    return ensureArray<Category>(res);
  },

  getProducts: async (params: SearchParams): Promise<PaginatedResult<Product>> => {
    const res = await api.get('/client/products', { params });
    return ensurePaginated<Product>(res);
  },

  getProductById: async (id: string): Promise<Product | null> => {
    const res = await api.get(`/client/products/${id}`);
    return ensureObject<Product>(res);
  },

  getHotProducts: async (): Promise<Product[]> => {
    const res = await api.get('/client/products/hot');
    return ensureArray<Product>(res);
  },

  getNewProducts: async (): Promise<Product[]> => {
    const res = await api.get('/client/products/new');
    return ensureArray<Product>(res);
  },
};
