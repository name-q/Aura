/**
 * 首页装修系统 - 类型定义（升级版）
 */

// 图片圆角类型
export type ImageRadius = 'none' | 'small' | 'medium' | 'large' | 'full';

// 通用跳转配置
export interface LinkConfig {
  type: 'none' | 'product' | 'category' | 'search' | 'url' | 'hot' | 'new';
  value: string;
  label?: string;
}

// ===== Hero Banner =====
export interface HeroBannerSlide {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: LinkConfig;
  imageRadius?: ImageRadius;
}

export interface HeroBannerModule {
  type: 'hero_banner';
  id: string;
  title: string;
  visible: boolean;
  config: {
    autoPlay: boolean;
    interval: number;
    slides: HeroBannerSlide[];
  };
}

// ===== Category Grid (Bento) =====
export interface CategoryGridItem {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  price: string;
  size: 'large' | 'medium' | 'small';
  link: LinkConfig;
  imageRadius?: ImageRadius;
}

export interface CategoryGridModule {
  type: 'category_grid';
  id: string;
  title: string;
  visible: boolean;
  config: {
    sectionTitle: string;
    items: CategoryGridItem[];
  };
}

// ===== New Arrivals =====
export interface NewArrivalsModule {
  type: 'new_arrivals';
  id: string;
  title: string;
  visible: boolean;
  config: {
    sectionTitle: string;
    source: 'new' | 'category';
    categoryId?: string;
    limit: number;
    viewAllLink: LinkConfig;
  };
}

// ===== Product Grid =====
export interface ProductGridModule {
  type: 'product_grid';
  id: string;
  title: string;
  visible: boolean;
  config: {
    sectionTitle: string;
    source: 'hot' | 'new' | 'category' | 'manual';
    categoryId?: string;
    productIds?: string[];
    limit: number;
    viewAllLink: LinkConfig;
  };
}

// 所有模块联合类型
export type DecorationModule = HeroBannerModule | CategoryGridModule | NewArrivalsModule | ProductGridModule;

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
  { type: 'hero_banner', name: 'Hero Banner', icon: 'image', description: '全宽大图 + 文字叠加 + CTA按钮' },
  { type: 'category_grid', name: '大类精选', icon: 'grid-2x2', description: 'Bento不规则网格布局' },
  { type: 'new_arrivals', name: '新品速递', icon: 'sparkles', description: '横向滚动商品卡片' },
  { type: 'product_grid', name: '商品推荐', icon: 'package', description: '6列响应式商品网格' },
];

// 创建默认模块
export function createDefaultModule(type: DecorationModule['type']): DecorationModule {
  const id = crypto.randomUUID();
  switch (type) {
    case 'hero_banner':
      return {
        type: 'hero_banner',
        id,
        title: 'Hero Banner',
        visible: true,
        config: {
          autoPlay: true,
          interval: 5,
          slides: [
            {
              id: crypto.randomUUID(),
              image: '',
              title: '企业采购季',
              subtitle: '精选高品质办公设备，提升企业运转效率。',
              ctaText: '立即选购',
              ctaLink: { type: 'category', value: '' },
              imageRadius: 'none',
            },
          ],
        },
      };
    case 'category_grid':
      return {
        type: 'category_grid',
        id,
        title: '大类精选',
        visible: true,
        config: {
          sectionTitle: '大类精选',
          items: [
            { id: crypto.randomUUID(), title: '核心设备', subtitle: '高性能终端', image: '', price: '', size: 'large', link: { type: 'category', value: '' }, imageRadius: 'medium' },
            { id: crypto.randomUUID(), title: '外设配件', subtitle: '人体工学', image: '', price: '', size: 'medium', link: { type: 'category', value: '' }, imageRadius: 'medium' },
            { id: crypto.randomUUID(), title: '影音通讯', subtitle: '降噪耳机', image: '', price: '', size: 'small', link: { type: 'category', value: '' }, imageRadius: 'medium' },
          ],
        },
      };
    case 'new_arrivals':
      return {
        type: 'new_arrivals',
        id,
        title: '新品速递',
        visible: true,
        config: {
          sectionTitle: '新品速递',
          source: 'new',
          limit: 6,
          viewAllLink: { type: 'new', value: '' },
        },
      };
    case 'product_grid':
      return {
        type: 'product_grid',
        id,
        title: '商品推荐',
        visible: true,
        config: {
          sectionTitle: '推荐集采物资',
          source: 'hot',
          limit: 12,
          viewAllLink: { type: 'hot', value: '' },
        },
      };
  }
}

// 默认首页模板
export const DEFAULT_HOME_TEMPLATE: DecorationModule[] = [
  {
    type: 'hero_banner',
    id: 'tpl-hero',
    title: 'Hero Banner',
    visible: true,
    config: {
      autoPlay: true,
      interval: 5,
      slides: [
        {
          id: 'tpl-slide-1',
          image: '',
          title: '企业采购季',
          subtitle: '精选高品质办公设备，提升企业运转效率。限时特惠，全品类满减。',
          ctaText: '立即选购',
          ctaLink: { type: 'category', value: '' },
          imageRadius: 'none',
        },
      ],
    },
  },
  {
    type: 'category_grid',
    id: 'tpl-category',
    title: '大类精选',
    visible: true,
    config: {
      sectionTitle: '大类精选',
      items: [
        { id: 'tpl-cg-1', title: '高性能生产力终端', subtitle: '全新 M 系列芯片，算力跃升', image: '', price: '', size: 'large', link: { type: 'category', value: '' }, imageRadius: 'medium' },
        { id: 'tpl-cg-2', title: '外设配件', subtitle: '人体工学设计', image: '', price: '', size: 'medium', link: { type: 'category', value: '' }, imageRadius: 'medium' },
        { id: 'tpl-cg-3', title: '影音通讯', subtitle: '降噪会议耳机', image: '', price: '', size: 'small', link: { type: 'category', value: '' }, imageRadius: 'medium' },
        { id: 'tpl-cg-4', title: '护眼台灯', subtitle: '无频闪', image: '', price: '¥399', size: 'small', link: { type: 'category', value: '' }, imageRadius: 'medium' },
      ],
    },
  },
  {
    type: 'new_arrivals',
    id: 'tpl-new',
    title: '新品速递',
    visible: true,
    config: {
      sectionTitle: '新品速递',
      source: 'new',
      limit: 6,
      viewAllLink: { type: 'new', value: '' },
    },
  },
  {
    type: 'product_grid',
    id: 'tpl-products',
    title: '推荐集采物资',
    visible: true,
    config: {
      sectionTitle: '推荐集采物资',
      source: 'hot',
      limit: 12,
      viewAllLink: { type: 'hot', value: '' },
    },
  },
];
