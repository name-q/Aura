import api from './api';
import type { Product, PaginatedResult, SearchParams, Category, Banner } from '@/types';

// Mock data for development
const mockBanners: Banner[] = [
  {
    id: '1',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1400&h=600&fit=crop',
    title: '探索灵感之光',
    subtitle: '2026 春季新品系列',
    link: '/search?keyword=新品',
  },
  {
    id: '2',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1400&h=600&fit=crop',
    title: '极简美学',
    subtitle: '精选设计师品牌',
    link: '/search?keyword=设计师',
  },
  {
    id: '3',
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1400&h=600&fit=crop',
    title: '品质生活',
    subtitle: '用心甄选每一件',
    link: '/search?keyword=品质',
  },
];

const mockCategories: Category[] = [
  { id: '1', name: '服装', icon: '👔' },
  { id: '2', name: '鞋靴', icon: '👟' },
  { id: '3', name: '箱包', icon: '👜' },
  { id: '4', name: '配饰', icon: '💍' },
  { id: '5', name: '数码', icon: '📱' },
  { id: '6', name: '家居', icon: '🏠' },
  { id: '7', name: '美妆', icon: '💄' },
  { id: '8', name: '运动', icon: '⚽' },
];

const mockProducts: Product[] = Array.from({ length: 24 }, (_, i) => ({
  id: `product-${i + 1}`,
  name: [
    '极简主义羊绒大衣',
    '经典白色衬衫',
    '设计师联名运动鞋',
    '真皮手工托特包',
    '天然珍珠项链',
    '无线降噪耳机',
    '北欧风格台灯',
    '有机棉质T恤',
    '高腰修身牛仔裤',
    '轻奢真丝围巾',
    '智能运动手表',
    '手工编织收纳篮',
  ][i % 12],
  description: '精选优质材料，匠心工艺打造，为您带来极致体验。',
  price: [1299, 599, 1899, 2499, 899, 1599, 459, 299, 699, 1099, 2299, 189][i % 12],
  originalPrice: [1699, 799, 2399, 3199, 1199, 1999, 599, 399, 899, 1399, 2899, 259][i % 12],
  images: [
    `https://picsum.photos/seed/${i + 1}/800/800`,
    `https://picsum.photos/seed/${i + 100}/800/800`,
    `https://picsum.photos/seed/${i + 200}/800/800`,
    `https://picsum.photos/seed/${i + 300}/800/800`,
  ],
  category: mockCategories[i % 8].name,
  categoryId: mockCategories[i % 8].id,
  tags: ['新品', '热卖', '限量', '经典'][i % 4] ? [['新品', '热卖', '限量', '经典'][i % 4]] : [],
  sales: Math.floor(Math.random() * 5000) + 100,
  stock: Math.floor(Math.random() * 200) + 10,
  skus: [
    {
      id: `sku-${i}-1`,
      name: '默认',
      specs: { 颜色: '黑色', 尺码: 'M' },
      price: [1299, 599, 1899, 2499, 899, 1599, 459, 299, 699, 1099, 2299, 189][i % 12],
      stock: 50,
    },
    {
      id: `sku-${i}-2`,
      name: '白色 L',
      specs: { 颜色: '白色', 尺码: 'L' },
      price: [1299, 599, 1899, 2499, 899, 1599, 459, 299, 699, 1099, 2299, 189][i % 12],
      stock: 30,
    },
  ],
  specs: [
    { name: '颜色', values: [{ label: '黑色', value: '黑色' }, { label: '白色', value: '白色' }, { label: '灰色', value: '灰色' }] },
    { name: '尺码', values: [{ label: 'S', value: 'S' }, { label: 'M', value: 'M' }, { label: 'L', value: 'L' }, { label: 'XL', value: 'XL' }] },
  ],
  details: '<p>精选优质材料，匠心工艺打造。</p><p>舒适透气，四季皆宜。</p>',
  createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
}));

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
    // 如果还有一层 data 包装
    if ('data' in obj && obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
      return obj.data as T;
    }
    return res as T;
  }
  return null;
}

// Service functions (using mock data, will connect to real API later)
export const productService = {
  getBanners: async (): Promise<Banner[]> => {
    try {
      const res = await api.get('/banners');
      return ensureArray<Banner>(res);
    } catch {
      return mockBanners;
    }
  },

  getCategories: async (): Promise<Category[]> => {
    try {
      const res = await api.get('/client/products/categories');
      return ensureArray<Category>(res);
    } catch {
      return mockCategories;
    }
  },

  getProducts: async (params: SearchParams): Promise<PaginatedResult<Product>> => {
    try {
      const res = await api.get('/products', { params });
      return ensurePaginated<Product>(res);
    } catch {
      // Mock filtering and pagination
      let filtered = [...mockProducts];

      if (params.keyword) {
        const kw = params.keyword.toLowerCase();
        filtered = filtered.filter(
          (p) => p.name.toLowerCase().includes(kw) || p.category.toLowerCase().includes(kw)
        );
      }

      if (params.categoryId) {
        filtered = filtered.filter((p) => p.categoryId === params.categoryId);
      }

      if (params.minPrice !== undefined) {
        filtered = filtered.filter((p) => p.price >= params.minPrice!);
      }

      if (params.maxPrice !== undefined) {
        filtered = filtered.filter((p) => p.price <= params.maxPrice!);
      }

      // Sort
      switch (params.sortBy) {
        case 'price_asc':
          filtered.sort((a, b) => a.price - b.price);
          break;
        case 'price_desc':
          filtered.sort((a, b) => b.price - a.price);
          break;
        case 'sales':
          filtered.sort((a, b) => b.sales - a.sales);
          break;
        case 'newest':
          filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          break;
      }

      const start = (params.page - 1) * params.pageSize;
      const items = filtered.slice(start, start + params.pageSize);

      return {
        items,
        total: filtered.length,
        page: params.page,
        pageSize: params.pageSize,
        totalPages: Math.ceil(filtered.length / params.pageSize),
      };
    }
  },

  getProductById: async (id: string): Promise<Product | null> => {
    try {
      const res = await api.get(`/products/${id}`);
      return ensureObject<Product>(res);
    } catch {
      return mockProducts.find((p) => p.id === id) || null;
    }
  },

  getHotProducts: async (): Promise<Product[]> => {
    try {
      const res = await api.get('/products/hot');
      return ensureArray<Product>(res);
    } catch {
      return [...mockProducts].sort((a, b) => b.sales - a.sales).slice(0, 8);
    }
  },

  getNewProducts: async (): Promise<Product[]> => {
    try {
      const res = await api.get('/products/new');
      return ensureArray<Product>(res);
    } catch {
      return [...mockProducts]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 8);
    }
  },
};
