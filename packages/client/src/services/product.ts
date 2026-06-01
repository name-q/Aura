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
      items: Array.isArray(obj.items) ? obj.items : Array.isArray(obj.list) ? obj.list : Array.isArray(obj.data) ? obj.data : [],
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

/**
 * 格式化商品列表项
 * 后端返回 { images: string[], price: "99", category: "分类名" }
 * 前端需要 { images: string[], price: number, category: "分类名" }
 */
function normalizeProduct(raw: any): Product {
  return {
    ...raw,
    images: Array.isArray(raw.images) ? raw.images : (raw.image ? [raw.image] : []),
    price: typeof raw.price === 'string' ? parseFloat(raw.price) || 0 : (raw.price || 0),
    originalPrice: raw.originalPrice ? (typeof raw.originalPrice === 'string' ? parseFloat(raw.originalPrice) : raw.originalPrice) : undefined,
    category: typeof raw.category === 'object' ? raw.category?.name || '' : (raw.category || ''),
    categoryId: raw.categoryId || (typeof raw.category === 'object' ? raw.category?.id : '') || '',
    sales: raw.salesCount || raw.sales || 0,
    skus: Array.isArray(raw.skus) ? raw.skus.map((sku: any) => ({ ...sku, price: typeof sku.price === 'string' ? parseFloat(sku.price) || 0 : (sku.price || 0) })) : [],
  };
}

function normalizeProducts(list: any[]): Product[] {
  return list.map(normalizeProduct);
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
    const paginated = ensurePaginated<any>(res);
    return {
      ...paginated,
      items: normalizeProducts(paginated.items),
    };
  },

  getProductById: async (id: string): Promise<Product | null> => {
    const res = await api.get(`/client/products/${id}`);
    const raw = ensureObject<any>(res);
    return raw ? normalizeProduct(raw) : null;
  },

  getHotProducts: async (): Promise<Product[]> => {
    const res = await api.get('/client/products/hot');
    return normalizeProducts(ensureArray<any>(res));
  },

  getNewProducts: async (): Promise<Product[]> => {
    const res = await api.get('/client/products/new');
    return normalizeProducts(ensureArray<any>(res));
  },

  getProductsByIds: async (ids: string[]): Promise<Product[]> => {
    if (!ids.length) return [];
    const res = await api.post("/client/products/by-ids", { ids });
    return normalizeProducts(ensureArray<any>(res));
  },
};
