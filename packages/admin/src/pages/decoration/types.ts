/**
 * 首页装修系统 - 类型定义
 */

// 通用跳转配置
export interface LinkConfig {
  type: 'none' | 'product' | 'category' | 'search' | 'url' | 'hot' | 'new';
  value: string;
  label?: string;
}

// 轮播图项
export interface BannerItem {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  link: LinkConfig;
  sort: number;
}

// 轮播图模块
export interface BannerModule {
  type: 'banner';
  id: string;
  title: string;
  visible: boolean;
  config: {
    autoPlay: boolean;
    interval: number;
    items: BannerItem[];
  };
}

// 金刚区项
export interface CategoryNavItem {
  id: string;
  name: string;
  icon: string;
  image: string;
  link: LinkConfig;
  sort: number;
}

// 金刚区模块
export interface CategoryNavModule {
  type: 'categoryNav';
  id: string;
  title: string;
  visible: boolean;
  config: {
    style: 'icon' | 'image';
    columns: number;
    items: CategoryNavItem[];
  };
}

// 商品推荐模块
export interface ProductModule {
  type: 'product';
  id: string;
  title: string;
  visible: boolean;
  config: {
    source: 'hot' | 'new' | 'category' | 'manual';
    categoryId?: string;
    productIds?: string[];
    limit: number;
    columns: number;
    showPrice: boolean;
    showSales: boolean;
    viewAllLink: LinkConfig;
  };
}

// 所有模块联合类型
export type DecorationModule = BannerModule | CategoryNavModule | ProductModule;

// 页面配置
export interface PageConfig {
  id: string;
  name: string;
  status: 'DRAFT' | 'PUBLISHED';
  modules: DecorationModule[];
  version: number;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// 模块类型元信息
export interface ModuleTypeMeta {
  type: DecorationModule['type'];
  name: string;
  icon: string;
  description: string;
}

export const MODULE_TYPES: ModuleTypeMeta[] = [
  { type: 'banner', name: '轮播图', icon: 'image', description: '首页顶部轮播广告图' },
  { type: 'categoryNav', name: '金刚区', icon: 'grid-2x2', description: '分类快捷入口导航' },
  { type: 'product', name: '商品推荐', icon: 'package', description: '商品列表展示区块' },
];

// 创建默认模块
export function createDefaultModule(type: DecorationModule['type']): DecorationModule {
  const id = crypto.randomUUID();
  switch (type) {
    case 'banner':
      return {
        type: 'banner',
        id,
        title: '轮播图',
        visible: true,
        config: {
          autoPlay: true,
          interval: 5,
          items: [],
        },
      };
    case 'categoryNav':
      return {
        type: 'categoryNav',
        id,
        title: '金刚区',
        visible: true,
        config: {
          style: 'icon',
          columns: 4,
          items: [],
        },
      };
    case 'product':
      return {
        type: 'product',
        id,
        title: '商品推荐',
        visible: true,
        config: {
          source: 'hot',
          limit: 6,
          columns: 2,
          showPrice: true,
          showSales: true,
          viewAllLink: { type: 'hot', value: '' },
        },
      };
  }
}
