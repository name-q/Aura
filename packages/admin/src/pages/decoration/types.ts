/**
 * 首页装修系统 - 类型定义（升级版）
 */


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

// ===== Hero Banner Text (图文Hero) =====
export interface HeroBannerTextModule {
  type: 'hero_banner_text';
  id: string;
  title: string;
  visible: boolean;
  config: {
    heading: string;
    description: string;
    primaryBtnText: string;
    primaryBtnLink: LinkConfig;
    secondaryBtnText: string;
    secondaryBtnLink: LinkConfig;
    image: string;
  };
}

// ===== Category Grid (Bento) =====
export interface CategoryGridItem {
  tag?: string;
  id: string;
  title: string;
  subtitle: string;
  image: string;
  price?: string;
  size: 'large' | 'medium' | 'small';
  link: LinkConfig;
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

// ===== Category Bar (分类导航条) =====
export interface CategoryBarItem {
  id: string;
  icon: string;
  label: string;
  link: LinkConfig;
}

export interface CategoryBarModule {
  type: 'category_bar';
  id: string;
  title: string;
  visible: boolean;
  config: {
    items: CategoryBarItem[];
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
    source: 'new' | 'category' | 'manual';
    categoryId?: string;
    productIds?: string[];
    _selectedProducts?: { id: string; name: string; image?: string; price?: number }[];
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
    _selectedProducts?: { id: string; name: string; image?: string; price?: number }[];
    limit: number;
    viewAllLink: LinkConfig;
  };
}

// ===== Product Showcase (精选单品) =====
export interface ProductShowcaseModule {
  type: 'product_showcase';
  id: string;
  title: string;
  visible: boolean;
  config: {
    sectionTitle: string;
    source: 'hot' | 'new' | 'category' | 'manual';
    categoryId?: string;
    productIds?: string[];
    _selectedProducts?: { id: string; name: string; image?: string; price?: number }[];
    limit: number;
    viewAllLink: LinkConfig;
  };
}

// ===== Spacer (空白占位) =====
export interface SpacerModule {
  type: 'spacer';
  id: string;
  title: string;
  visible: boolean;
  config: {
    height: number; // px
    backgroundColor?: string; // 背景颜色，默认白色
  };
}

// 所有模块联合类型
export type DecorationModule =
  | HeroBannerModule
  | HeroBannerTextModule
  | CategoryGridModule
  | CategoryBarModule
  | NewArrivalsModule
  | ProductGridModule
  | ProductShowcaseModule
  | SpacerModule;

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
  { type: 'hero_banner_text', name: '图文Hero', icon: 'layout', description: '左文右图，图文混排布局' },
  { type: 'category_grid', name: '大类精选', icon: 'grid-2x2', description: 'Bento不规则网格布局' },
  { type: 'category_bar', name: '分类导航条', icon: 'navigation', description: '横向图标+文字导航条' },
  { type: 'new_arrivals', name: '新品速递', icon: 'sparkles', description: '横向滚动商品卡片' },
  { type: 'product_grid', name: '商品推荐', icon: 'package', description: '6列响应式商品网格' },
  { type: 'product_showcase', name: '精选单品', icon: 'star', description: '4列白底产品图风格' },
  { type: 'spacer', name: '留白', icon: 'minus', description: '可调高度和颜色的留白区域' },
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
            },
          ],
        },
      };
    case 'hero_banner_text':
      return {
        type: 'hero_banner_text',
        id,
        title: '图文Hero',
        visible: true,
        config: {
          heading: '重塑企业采购新体验',
          description: '灵光商城为您提供一站式、高效能的智能化采购方案。极简流程，卓越品质，赋能企业数字化转型。',
          primaryBtnText: '立即探索',
          primaryBtnLink: { type: 'category', value: '' },
          secondaryBtnText: '了解方案',
          secondaryBtnLink: { type: 'url', value: '' },
          image: '',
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
            {
              id: crypto.randomUUID(),
              title: '办公设备',
              subtitle: '企业核心设备一站采购',
              image: '',
              size: 'large' as const,
              link: { type: 'category' as const, value: '' },
            },
            {
              id: crypto.randomUUID(),
              title: '打印耗材',
              subtitle: '',
              image: '',
              size: 'small' as const,
              link: { type: 'category' as const, value: '' },
            },
            {
              id: crypto.randomUUID(),
              title: '办公家具',
              subtitle: '',
              image: '',
              size: 'small' as const,
              link: { type: 'category' as const, value: '' },
            },
          ],
        },
      };
    case 'category_bar':
      return {
        type: 'category_bar',
        id,
        title: '分类导航条',
        visible: true,
        config: {
          items: [
            { id: crypto.randomUUID(), icon: 'computer', label: '办公设备', link: { type: 'category', value: '' } },
            { id: crypto.randomUUID(), icon: 'print', label: '打印耗材', link: { type: 'category', value: '' } },
            { id: crypto.randomUUID(), icon: 'chair', label: '办公家具', link: { type: 'category', value: '' } },
            { id: crypto.randomUUID(), icon: 'lightbulb', label: '照明电器', link: { type: 'category', value: '' } },
            { id: crypto.randomUUID(), icon: 'cleaning_services', label: '清洁用品', link: { type: 'category', value: '' } },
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
    case 'product_showcase':
      return {
        type: 'product_showcase',
        id,
        title: '精选单品',
        visible: true,
        config: {
          sectionTitle: '精选单品',
          source: 'hot',
          limit: 8,
          viewAllLink: { type: 'hot', value: '' },
        },
      };
    case 'spacer':
      return {
        type: 'spacer',
        id,
        title: '留白',
        visible: true,
        config: {
          height: 40,
          backgroundColor: "#ffffff",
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
        { id: 'tpl-cat-1', title: '办公设备', subtitle: '企业核心设备一站采购', tag: '核心设备', image: '', size: 'large', link: { type: 'category', value: '' } },
        { id: 'tpl-cat-2', title: '打印耗材', subtitle: '', image: '', size: 'small', link: { type: 'category', value: '' } },
        { id: 'tpl-cat-3', title: '办公家具', subtitle: '', image: '', size: 'small', link: { type: 'category', value: '' } },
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
