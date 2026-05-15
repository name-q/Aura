import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface ValidationIssue {
  moduleIndex: number;
  moduleType: string;
  field: string;
  type: 'product_deleted' | 'product_off_sale' | 'category_deleted' | 'category_disabled' | 'image_missing' | 'link_invalid';
  message: string;
  refId: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

// 从模块配置中提取所有引用的商品ID
function extractProductIds(modules: any[]): Map<string, { moduleIndex: number; moduleType: string; field: string }[]> {
  const refs = new Map<string, { moduleIndex: number; moduleType: string; field: string }[]>();

  modules.forEach((mod, idx) => {
    const config = mod.config;
    if (!config) return;

    // product_grid, new_arrivals, product_showcase 都可能有 productIds
    if (config.productIds && Array.isArray(config.productIds)) {
      config.productIds.forEach((pid: string, pidIdx: number) => {
        if (!pid) return;
        const existing = refs.get(pid) || [];
        existing.push({ moduleIndex: idx, moduleType: mod.type, field: `productIds[${pidIdx}]` });
        refs.set(pid, existing);
      });
    }
  });

  return refs;
}

// 从模块配置中提取所有引用的分类ID
function extractCategoryIds(modules: any[]): Map<string, { moduleIndex: number; moduleType: string; field: string }[]> {
  const refs = new Map<string, { moduleIndex: number; moduleType: string; field: string }[]>();

  modules.forEach((mod, idx) => {
    const config = mod.config;
    if (!config) return;

    // categoryId 字段
    if (config.categoryId) {
      const existing = refs.get(config.categoryId) || [];
      existing.push({ moduleIndex: idx, moduleType: mod.type, field: 'categoryId' });
      refs.set(config.categoryId, existing);
    }

    // category_grid items 中的 link.value (type=category)
    if (config.items && Array.isArray(config.items)) {
      config.items.forEach((item: any, itemIdx: number) => {
        if (item.link?.type === 'category' && item.link.value) {
          const existing = refs.get(item.link.value) || [];
          existing.push({ moduleIndex: idx, moduleType: mod.type, field: `items[${itemIdx}].link.value` });
          refs.set(item.link.value, existing);
        }
        // category_bar items 中的 link
        if (item.categoryId) {
          const existing = refs.get(item.categoryId) || [];
          existing.push({ moduleIndex: idx, moduleType: mod.type, field: `items[${itemIdx}].categoryId` });
          refs.set(item.categoryId, existing);
        }
      });
    }

    // slides 中的 ctaLink
    if (config.slides && Array.isArray(config.slides)) {
      config.slides.forEach((slide: any, slideIdx: number) => {
        if (slide.ctaLink?.type === 'category' && slide.ctaLink.value) {
          const existing = refs.get(slide.ctaLink.value) || [];
          existing.push({ moduleIndex: idx, moduleType: mod.type, field: `slides[${slideIdx}].ctaLink.value` });
          refs.set(slide.ctaLink.value, existing);
        }
      });
    }

    // viewAllLink
    if (config.viewAllLink?.type === 'category' && config.viewAllLink.value) {
      const existing = refs.get(config.viewAllLink.value) || [];
      existing.push({ moduleIndex: idx, moduleType: mod.type, field: 'viewAllLink.value' });
      refs.set(config.viewAllLink.value, existing);
    }

    // hero_banner_text primaryBtnLink / secondaryBtnLink
    if (config.primaryBtnLink?.type === 'category' && config.primaryBtnLink.value) {
      const existing = refs.get(config.primaryBtnLink.value) || [];
      existing.push({ moduleIndex: idx, moduleType: mod.type, field: 'primaryBtnLink.value' });
      refs.set(config.primaryBtnLink.value, existing);
    }
    if (config.secondaryBtnLink?.type === 'category' && config.secondaryBtnLink.value) {
      const existing = refs.get(config.secondaryBtnLink.value) || [];
      existing.push({ moduleIndex: idx, moduleType: mod.type, field: 'secondaryBtnLink.value' });
      refs.set(config.secondaryBtnLink.value, existing);
    }
  });

  return refs;
}

// 从模块配置中提取所有图片URL（仅OSS图片）
function extractImageUrls(modules: any[]): Map<string, { moduleIndex: number; moduleType: string; field: string }[]> {
  const refs = new Map<string, { moduleIndex: number; moduleType: string; field: string }[]>();

  const isOssUrl = (url: string) => {
    // 只检查内部OSS图片，外部URL跳过
    return url && (url.includes('/uploads/') || url.includes('oss') || url.startsWith('/'));
  };

  modules.forEach((mod, idx) => {
    const config = mod.config;
    if (!config) return;

    // image 字段
    if (config.image && isOssUrl(config.image)) {
      const existing = refs.get(config.image) || [];
      existing.push({ moduleIndex: idx, moduleType: mod.type, field: 'image' });
      refs.set(config.image, existing);
    }

    // slides 中的 image
    if (config.slides && Array.isArray(config.slides)) {
      config.slides.forEach((slide: any, slideIdx: number) => {
        if (slide.image && isOssUrl(slide.image)) {
          const existing = refs.get(slide.image) || [];
          existing.push({ moduleIndex: idx, moduleType: mod.type, field: `slides[${slideIdx}].image` });
          refs.set(slide.image, existing);
        }
      });
    }

    // items 中的 image
    if (config.items && Array.isArray(config.items)) {
      config.items.forEach((item: any, itemIdx: number) => {
        if (item.image && isOssUrl(item.image)) {
          const existing = refs.get(item.image) || [];
          existing.push({ moduleIndex: idx, moduleType: mod.type, field: `items[${itemIdx}].image` });
          refs.set(item.image, existing);
        }
      });
    }
  });

  return refs;
}

export const validateService = {
  async validatePageConfig(pageConfigId: string): Promise<ValidationResult> {
    const pageConfig = await prisma.pageConfig.findUnique({ where: { id: pageConfigId } });
    if (!pageConfig) throw new Error('页面配置不存在');

    const modules = pageConfig.modules as any[];
    if (!Array.isArray(modules) || modules.length === 0) {
      return { valid: true, issues: [] };
    }

    const issues: ValidationIssue[] = [];

    // 1. 校验商品引用
    const productRefs = extractProductIds(modules);
    if (productRefs.size > 0) {
      const productIds = Array.from(productRefs.keys());
      const products = await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, status: true },
      });
      const productMap = new Map(products.map(p => [p.id, p.status]));

      for (const [pid, locations] of productRefs) {
        const status = productMap.get(pid);
        if (!status) {
          // 商品不存在
          for (const loc of locations) {
            issues.push({
              ...loc,
              type: 'product_deleted',
              message: '商品已删除',
              refId: pid,
            });
          }
        } else if (status === 'OFF_SALE' || status === 'DRAFT') {
          // 商品已下架或草稿
          for (const loc of locations) {
            issues.push({
              ...loc,
              type: 'product_off_sale',
              message: status === 'OFF_SALE' ? '商品已下架' : '商品未发布',
              refId: pid,
            });
          }
        }
      }
    }

    // 2. 校验分类引用
    const categoryRefs = extractCategoryIds(modules);
    if (categoryRefs.size > 0) {
      const categoryIds = Array.from(categoryRefs.keys());
      const categories = await prisma.category.findMany({
        where: { id: { in: categoryIds } },
        select: { id: true, status: true },
      });
      const categoryMap = new Map(categories.map(c => [c.id, c.status]));

      for (const [cid, locations] of categoryRefs) {
        const status = categoryMap.get(cid);
        if (status === undefined) {
          for (const loc of locations) {
            issues.push({
              ...loc,
              type: 'category_deleted',
              message: '分类不存在',
              refId: cid,
            });
          }
        } else if (status === false) {
          for (const loc of locations) {
            issues.push({
              ...loc,
              type: 'category_disabled',
              message: '分类已禁用',
              refId: cid,
            });
          }
        }
      }
    }

    // 3. 校验图片引用（检查assets表）
    const imageRefs = extractImageUrls(modules);
    if (imageRefs.size > 0) {
      const imageUrls = Array.from(imageRefs.keys());
      const assets = await prisma.asset.findMany({
        where: { url: { in: imageUrls } },
        select: { url: true },
      });
      const assetUrlSet = new Set(assets.map(a => a.url));

      for (const [url, locations] of imageRefs) {
        if (!assetUrlSet.has(url)) {
          for (const loc of locations) {
            issues.push({
              ...loc,
              type: 'image_missing',
              message: '图片资源不存在',
              refId: url,
            });
          }
        }
      }
    }

    return {
      valid: issues.length === 0,
      issues,
    };
  },
};
