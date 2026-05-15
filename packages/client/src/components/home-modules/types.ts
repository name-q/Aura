/**
 * 首页装修模块 - 共享类型定义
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
}

export interface HeroBannerConfig {
  autoPlay: boolean;
  interval: number;
  slides: HeroBannerSlide[];
}

export interface HeroBannerModule {
  type: 'hero_banner';
  id: string;
  title: string;
  visible: boolean;
  config: HeroBannerConfig;
}

// ===== Hero Banner Text (图文Hero) =====
export interface HeroBannerTextConfig {
  heading: string;
  description: string;
  primaryBtnText: string;
  primaryBtnLink: LinkConfig;
  secondaryBtnText: string;
  secondaryBtnLink: LinkConfig;
  image: string;
}

export interface HeroBannerTextModule {
  type: 'hero_banner_text';
  id: string;
  title: string;
  visible: boolean;
  config: HeroBannerTextConfig;
}

// ===== Category Grid (Bento) =====
export interface CategoryGridItem {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  price?: string;
  size: 'large' | 'medium' | 'small';
  link: LinkConfig;
  imageRadius?: ImageRadius;
}

export interface CategoryGridConfig {
  sectionTitle: string;
  items: CategoryGridItem[];
}

export interface CategoryGridModule {
  type: 'category_grid';
  id: string;
  title: string;
  visible: boolean;
  config: CategoryGridConfig;
}

// ===== Category Bar (分类导航条) =====
export interface CategoryBarItem {
  id: string;
  icon: string;
  label: string;
  link: LinkConfig;
}

export interface CategoryBarConfig {
  items: CategoryBarItem[];
}

export interface CategoryBarModule {
  type: 'category_bar';
  id: string;
  title: string;
  visible: boolean;
  config: CategoryBarConfig;
}

// ===== New Arrivals =====
export interface NewArrivalsConfig {
  sectionTitle: string;
  source: 'new' | 'category' | 'manual';
  categoryId?: string;
  productIds?: string[];
  limit: number;
  viewAllLink: LinkConfig;
}

export interface NewArrivalsModule {
  type: 'new_arrivals';
  id: string;
  title: string;
  visible: boolean;
  config: NewArrivalsConfig;
}

// ===== Product Grid =====
export interface ProductGridConfig {
  sectionTitle: string;
  source: 'hot' | 'new' | 'category' | 'manual';
  categoryId?: string;
  productIds?: string[];
  limit: number;
  viewAllLink: LinkConfig;
}

export interface ProductGridModule {
  type: 'product_grid';
  id: string;
  title: string;
  visible: boolean;
  config: ProductGridConfig;
}

// ===== Product Showcase (精选单品) =====
export interface ProductShowcaseConfig {
  sectionTitle: string;
  source: 'hot' | 'new' | 'category' | 'manual';
  categoryId?: string;
  productIds?: string[];
  limit: number;
  viewAllLink: LinkConfig;
}

export interface ProductShowcaseModule {
  type: 'product_showcase';
  id: string;
  title: string;
  visible: boolean;
  config: ProductShowcaseConfig;
}

// 所有模块联合类型
export type HomeModule =
  | HeroBannerModule
  | HeroBannerTextModule
  | CategoryGridModule
  | CategoryBarModule
  | NewArrivalsModule
  | ProductGridModule
  | ProductShowcaseModule;

// 页面配置
export interface HomePageConfig {
  id: string;
  modules: HomeModule[];
}

// 工具函数：获取跳转链接
export function getLinkUrl(link: LinkConfig): string | null {
  if (!link) return null;
  switch (link.type) {
    case 'product': return `/product/${link.value}`;
    case 'category': return `/search?categoryId=${link.value}`;
    case 'search': return `/search?keyword=${link.value}`;
    case 'hot': return '/search?sortBy=sales';
    case 'new': return '/search?sortBy=newest';
    case 'url': return link.value;
    default: return null;
  }
}

// 默认模板
export const DEFAULT_HOME_MODULES: HomeModule[] = [
  {
    type: 'hero_banner',
    id: 'default-hero',
    title: 'Hero Banner',
    visible: true,
    config: {
      autoPlay: true,
      interval: 5,
      slides: [
        {
          id: 'slide-1',
          image: '',
          title: '企业采购季',
          subtitle: '精选高品质办公设备，提升企业运转效率。限时特惠，全品类满减。',
          ctaText: '立即选购',
          ctaLink: { type: 'category', value: '' },
        },
      ],
    },
  },
  {
    type: 'category_grid',
    id: 'default-category',
    title: '大类精选',
    visible: true,
    config: {
      sectionTitle: '大类精选',
      items: [
        { id: 'cg-1', title: '高性能生产力终端', subtitle: '全新 M 系列芯片，算力跃升', image: '', size: 'large', link: { type: 'category', value: '' }, imageRadius: 'medium' },
        { id: 'cg-2', title: '外设配件', subtitle: '人体工学设计', image: '', size: 'medium', link: { type: 'category', value: '' }, imageRadius: 'medium' },
        { id: 'cg-3', title: '影音通讯', subtitle: '降噪会议耳机', image: '', size: 'small', link: { type: 'category', value: '' }, imageRadius: 'medium' },
        { id: 'cg-4', title: '护眼台灯', subtitle: '无频闪', image: '', size: 'small', link: { type: 'category', value: '' }, imageRadius: 'medium' },
      ],
    },
  },
  {
    type: 'new_arrivals',
    id: 'default-new',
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
    id: 'default-products',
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
