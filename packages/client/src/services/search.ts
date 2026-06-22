import api from './api';

export interface SearchResult {
  id: string;
  name: string;
  brand: string;
  description: string;
  categoryId: string;
  categoryName: string;
  price: number;
  maxPrice: number;
  salesCount: number;
  image: string;
  createdAt: string;
  unit?: string;
  minOrder?: number;
  _highlight: Record<string, string[]>;
}

export interface SearchResponse {
  items: SearchResult[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SearchParams {
  keyword: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: 'relevance' | 'price_asc' | 'price_desc' | 'sales' | 'newest';
  page?: number;
  pageSize?: number;
}

function ensureSearchResponse(res: unknown): SearchResponse {
  if (res && typeof res === 'object') {
    const obj = res as Record<string, unknown>;
    const items = Array.isArray(obj.items) ? obj.items : Array.isArray(obj.list) ? obj.list : [];
    return {
      items: items as SearchResult[],
      total: typeof obj.total === 'number' ? obj.total : 0,
      page: typeof obj.page === 'number' ? obj.page : 1,
      pageSize: typeof obj.pageSize === 'number' ? obj.pageSize : 20,
    };
  }
  return { items: [], total: 0, page: 1, pageSize: 20 };
}

export const searchService = {
  /** ES 驱动搜索 */
  search: async (params: SearchParams): Promise<SearchResponse> => {
    const res = await api.get('/client/products/search', { params });
    return ensureSearchResponse(res);
  },

  /** 搜索建议 */
  suggest: async (keyword: string): Promise<string[]> => {
    const res = await api.get('/client/products/suggest', { params: { keyword } });
    if (res && typeof res === 'object' && Array.isArray((res as any).suggestions)) {
      return (res as any).suggestions;
    }
    return [];
  },

  /** 热门搜索 */
  getHotSearches: async (): Promise<string[]> => {
    const res = await api.get('/client/products/hot-searches');
    if (res && typeof res === 'object' && Array.isArray((res as any).keywords)) {
      return (res as any).keywords;
    }
    return [];
  },
};
