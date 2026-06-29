import { PrismaClient, ProductStatus, Prisma } from '@prisma/client';
import { getProducer, TOPICS } from './kafka.js';
import { logger } from '../utils/logger.js';
import { tryDeleteOssObject, tryBatchDeleteOssObjects } from './oss.service.js';

const prisma = new PrismaClient();

export interface ProductListQuery {
  page?: number;
  pageSize?: number;
  keyword?: string;
  categoryId?: string;
  status?: ProductStatus;
  imageTransferStatus?: string;
  sourcePlatform?: string;
}

export interface CreateProductDto {
  name: string;
  categoryId: string;
  brand?: string;
  description?: string;
  detail?: string;
  status?: ProductStatus;
  imageTransferStatus?: string;
  sourcePlatform?: string;
  sort?: number;
  unit?: string;
  minOrder?: number;
  skus: {
    specs: Record<string, string>;
    price: number;
    stock: number;
    image?: string;
    barcode?: string;
    taxRate?: number;
    status?: boolean;
    techParams?: any;
    images?: string[];
    unit?: string;
    minOrder?: number;
  }[];
  images?: {
    url: string;
    sort?: number;
    type?: 'MAIN' | 'DETAIL' | 'SKU';
  }[];
}

export interface UpdateProductDto {
  name?: string;
  categoryId?: string;
  brand?: string;
  description?: string;
  detail?: string;
  status?: ProductStatus | boolean;
  sort?: number;
  unit?: string;
  minOrder?: number;
  skus?: {
    id?: string;
    specs: Record<string, string>;
    price: number;
    stock: number;
    image?: string;
    barcode?: string;
    taxRate?: number;
    status?: boolean;
    techParams?: any;
    images?: string[];
    unit?: string;
    minOrder?: number;
  }[];
  images?: {
    url: string;
    sort?: number;
    type?: 'MAIN' | 'DETAIL' | 'SKU';
  }[];
  tags?: string[];
  price?: number;
  stock?: number;
  taxRate?: number;
  techParams?: any;
}

// Product 模型允许的直接更新字段（白名单）
function pickProductFields(data: Record<string, any>) {
  const allowed: Record<string, any> = {};
  if (data.name !== undefined) allowed.name = data.name;
  if (data.brand !== undefined) allowed.brand = data.brand;
  if (data.description !== undefined) allowed.description = data.description;
  if (data.detail !== undefined) allowed.detail = data.detail;
  if (data.status !== undefined) {
    if (typeof data.status === 'boolean') {
      allowed.status = data.status ? 'ON_SALE' : 'OFF_SALE';
    } else {
      allowed.status = data.status;
    }
  }
  if (data.sort !== undefined) allowed.sort = data.sort;
  if (data.techParams !== undefined) allowed.techParams = data.techParams;
  if (data.tags !== undefined) allowed.tags = data.tags;
  if (data.unit !== undefined) allowed.unit = data.unit;
  if (data.minOrder !== undefined) allowed.minOrder = data.minOrder;
  if (data.sourceUrl !== undefined) allowed.sourceUrl = data.sourceUrl;
  if (data.sourcePlatform !== undefined) allowed.sourcePlatform = data.sourcePlatform;
  if (data.imageTransferStatus !== undefined) allowed.imageTransferStatus = data.imageTransferStatus;
  return allowed;
}

function isCuid(str: string): boolean {
  return /^c[a-z0-9]{24,}$/i.test(str);
}

// ============ ES 文档构建 ============

/**
 * 获取分类路径（从当前分类向上遍历到根）
 */
async function getCategoryPath(categoryId: string): Promise<{ name: string; path: string[] }> {
  const path: string[] = [];
  let currentId: string | null = categoryId;
  let categoryName = '';

  while (currentId) {
    const cat: { id: string; name: string; parentId: string | null } | null = await prisma.category.findUnique({
      where: { id: currentId },
      select: { id: true, name: true, parentId: true },
    });
    if (!cat) break;
    if (!categoryName) categoryName = cat.name;
    path.unshift(cat.name);
    currentId = cat.parentId;
  }

  return { name: categoryName, path };
}

/**
 * 构建 ES 文档数据
 */
async function buildESDocument(product: any): Promise<Record<string, unknown>> {
  const { name: categoryName, path: categoryPath } = await getCategoryPath(product.categoryId);

  const skus = product.skus || [];
  const activePrices = skus.filter((s: any) => s.status !== false).map((s: any) => s.price);
  const price = activePrices.length > 0 ? Math.min(...activePrices) : 0;
  const maxPrice = activePrices.length > 0 ? Math.max(...activePrices) : 0;
  const stock = skus.reduce((sum: number, s: any) => sum + (s.status !== false ? s.stock : 0), 0);

  const images = product.images || [];
  const mainImage = images.find((img: any) => img.type === 'MAIN');
  const image = mainImage?.url || images[0]?.url || '';

  const tags: string[] = Array.isArray(product.tags) ? product.tags : [];

  // suggest 字段：用于搜索建议
  const suggestInput = [product.name, product.brand, ...tags].filter(Boolean);

  return {
    id: product.id,
    name: product.name,
    brand: product.brand || '',
    description: product.description || '',
    tags,
    categoryId: product.categoryId,
    categoryName,
    categoryPath,
    status: product.status,
    price,
    maxPrice,
    stock,
    salesCount: product.salesCount || 0,
    image,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    unit: product.unit || '件',
    minOrder: product.minOrder || 1,
    suggest: { input: suggestInput },
  };
}

/**
 * 发送商品事件到 Kafka（不阻塞主流程）
 */
async function emitProductEvent(action: 'INDEX' | 'DELETE', productId: string, data?: Record<string, unknown>): Promise<void> {
  try {
    const producer = getProducer();
    await producer.send(TOPICS.PRODUCT_EVENTS, [
      {
        key: productId,
        value: { action, productId, data },
      },
    ]);
  } catch (err) {
    logger.error(`[ProductService] Failed to emit ${action} event for product ${productId}: ${(err as Error).message}`);
  }
}

/**
 * 收集商品关联的所有图片 URL（用于删除时清理 OSS）
 */
function collectProductImageUrls(product: any): string[] {
  const urls: string[] = [];

  // ProductImage 表中的图片
  if (product.images) {
    for (const img of product.images) {
      if (img.url) urls.push(img.url);
    }
  }

  // SKU 图片
  if (product.skus) {
    for (const sku of product.skus) {
      if (sku.image) urls.push(sku.image);
      // SKU 多图
      if (Array.isArray(sku.images)) {
        for (const imgUrl of sku.images) {
          if (imgUrl) urls.push(imgUrl);
        }
      }
    }
  }

  return urls;
}

// ============ Service ============

export const productService = {
  async list(query: ProductListQuery) {
    const { page = 1, pageSize = 20, keyword, categoryId, status, imageTransferStatus, sourcePlatform } = query;
    const where: Prisma.ProductWhereInput = {};

    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { brand: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
      ];
    }
    if (categoryId) where.categoryId = categoryId;
    if (status) where.status = status;
    if (imageTransferStatus) where.imageTransferStatus = imageTransferStatus;
    if (sourcePlatform) where.sourcePlatform = sourcePlatform;

    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true } },
          skus: true,
          images: { orderBy: { sort: 'asc' } },
        },
        orderBy: [{ sort: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return { items, total, page, pageSize };
  },

  async getById(id: string) {
    return prisma.product.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true } },
        skus: true,
        images: { orderBy: { sort: 'asc' } },
      },
    });
  },

  async create(data: CreateProductDto & { price?: number; stock?: number; taxRate?: number }) {
    const { skus, images, categoryId, price, stock, taxRate, ...rest } = data;
    const productData = pickProductFields(rest) as any;

    // 当 skus 为空时，创建默认 SKU（单规格商品）
    const skusToCreate = skus.length > 0 ? skus : [{
      specs: {} as Record<string, string>,
      price: price ?? 0,
      stock: stock ?? 0,
      taxRate: taxRate ?? 13,
    }];
    const product = await prisma.product.create({
      data: {
        ...productData,
        status: productData.status || 'DRAFT',
        category: { connect: { id: categoryId } },
        skus: {
          create: skusToCreate.map((sku) => ({
            specs: sku.specs,
            price: sku.price,
            stock: sku.stock,
            image: sku.image,
            barcode: sku.barcode,
            taxRate: sku.taxRate ?? 13,
            status: sku.status !== false,
            techParams: sku.techParams || null,
            images: sku.images?.length ? sku.images : Prisma.DbNull,
            unit: sku.unit || null,
            minOrder: sku.minOrder ?? null,
          })),
        },
        images: images
          ? {
              create: images.map((img, idx) => ({
                url: img.url,
                sort: img.sort ?? idx,
                type: img.type || 'MAIN',
              })),
            }
          : undefined,
      },
      include: {
        category: { select: { id: true, name: true } },
        skus: true,
        images: true,
      },
    });

    // 发送 INDEX 事件
    const esDoc = await buildESDocument(product);
    emitProductEvent('INDEX', product.id, esDoc);

    return product;
  },

  async update(id: string, data: UpdateProductDto) {
    const { skus, images, categoryId, ...rest } = data;
    const productData = pickProductFields(rest) as any;

    // 1. 更新商品基本信息
    await prisma.product.update({
      where: { id },
      data: {
        ...productData,
        ...(categoryId && { category: { connect: { id: categoryId } } }),
      },
    });

    // 2. SKU 更新：diff 策略
    if (skus && skus.length > 0) {
      // 多规格模式：按 diff 策略更新
      await this.updateSkus(id, skus);
    } else if (skus && skus.length === 0) {
      // 单规格模式：用顶层 price/stock/taxRate 更新默认 SKU
      const { price, stock, taxRate } = rest;
      const existingSkus = await prisma.productSku.findMany({ where: { productId: id } });
      if (existingSkus.length === 1) {
        // 更新唯一的 SKU
        await prisma.productSku.update({
          where: { id: existingSkus[0].id },
          data: {
            ...(price !== undefined && { price }),
            ...(stock !== undefined && { stock }),
            ...(taxRate !== undefined && { taxRate }),
          },
        });
      } else if (existingSkus.length === 0) {
        // 没有 SKU，创建默认的
        await prisma.productSku.create({
          data: {
            productId: id,
            specs: {},
            price: price ?? 0,
            stock: stock ?? 0,
            taxRate: taxRate ?? 13,
          },
        });
      } else {
        // 多个 SKU 变成单规格：删除所有旧 SKU，创建新默认 SKU
        const ossUrlsToDelete: string[] = [];
        for (const sku of existingSkus) {
          if ((sku as any).image) ossUrlsToDelete.push((sku as any).image);
          if (Array.isArray((sku as any).images)) {
            for (const img of (sku as any).images as string[]) {
              if (img) ossUrlsToDelete.push(img);
            }
          }
        }
        // 检查被订单引用的 SKU
        const referencedSkus = await prisma.orderItem.findMany({
          where: { skuId: { in: existingSkus.map(s => s.id) } },
          select: { skuId: true },
        });
        const referencedIds = new Set(referencedSkus.map(r => r.skuId));
        const canDelete = existingSkus.filter(s => !referencedIds.has(s.id)).map(s => s.id);
        const mustSoftDelete = existingSkus.filter(s => referencedIds.has(s.id)).map(s => s.id);
        const ops: Prisma.PrismaPromise<any>[] = [];
        if (canDelete.length > 0) {
          ops.push(prisma.cart.deleteMany({ where: { skuId: { in: canDelete } } }));
          ops.push(prisma.productSku.deleteMany({ where: { id: { in: canDelete } } }));
        }
        if (mustSoftDelete.length > 0) {
          ops.push(prisma.productSku.updateMany({ where: { id: { in: mustSoftDelete } }, data: { status: false } }));
          ops.push(prisma.cart.deleteMany({ where: { skuId: { in: mustSoftDelete } } }));
        }
        ops.push(prisma.productSku.create({
          data: { productId: id, specs: {}, price: price ?? 0, stock: stock ?? 0, taxRate: taxRate ?? 13 },
        }));
        await prisma.$transaction(ops);
        if (ossUrlsToDelete.length > 0) tryBatchDeleteOssObjects(ossUrlsToDelete);
      }
    }

    // 3. 图片更新：删除旧图 OSS 对象
    if (images) {
      // 获取旧图片列表
      const oldImages = await prisma.productImage.findMany({
        where: { productId: id },
        select: { url: true },
      });
      const oldUrls = oldImages.map((img) => img.url);
      const newUrls = new Set(images.map((img) => img.url));

      // 找出被移除的图片 URL
      const removedUrls = oldUrls.filter((url) => !newUrls.has(url));

      // 删除旧图片记录
      await prisma.productImage.deleteMany({ where: { productId: id } });
      if (images.length > 0) {
        await prisma.productImage.createMany({
          data: images.map((img, idx) => ({
            productId: id,
            url: img.url,
            sort: img.sort ?? idx,
            type: img.type || 'MAIN',
          })),
        });
      }

      // 异步清理被移除图片的 OSS 对象
      if (removedUrls.length > 0) {
        tryBatchDeleteOssObjects(removedUrls);
      }
    }

    const updated = await this.getById(id);

    // 发送 INDEX 事件
    if (updated) {
      const esDoc = await buildESDocument(updated);
      emitProductEvent('INDEX', id, esDoc);
    }

    return updated;
  },

  async updateSkus(
    productId: string,
    incomingSkus: UpdateProductDto['skus']
  ) {
    if (!incomingSkus) return;

    const existingSkus = await prisma.productSku.findMany({
      where: { productId },
      select: { id: true, image: true, images: true },
    });
    const existingMap = new Map(existingSkus.map((s) => [s.id, s]));

    const toUpdate: typeof incomingSkus = [];
    const toCreate: typeof incomingSkus = [];

    for (const sku of incomingSkus) {
      if (sku.id && isCuid(sku.id) && existingMap.has(sku.id)) {
        toUpdate.push(sku);
      } else {
        toCreate.push(sku);
      }
    }

    const incomingIds = new Set(
      incomingSkus.filter((s) => s.id && isCuid(s.id)).map((s) => s.id!)
    );
    const toRemoveIds = existingSkus
      .filter((s) => !incomingIds.has(s.id))
      .map((s) => s.id);

    // 收集需要删除的 OSS 图片
    const ossUrlsToDelete: string[] = [];

    // 被删除的 SKU 的图片
    for (const removeId of toRemoveIds) {
      const oldSku = existingMap.get(removeId);
      if (oldSku) {
        if (oldSku.image) ossUrlsToDelete.push(oldSku.image);
        if (Array.isArray(oldSku.images)) {
          for (const imgUrl of oldSku.images as string[]) {
            if (imgUrl) ossUrlsToDelete.push(imgUrl);
          }
        }
      }
    }

    // 被更新的 SKU：检查图片是否被替换
    for (const sku of toUpdate) {
      const oldSku = existingMap.get(sku.id!);
      if (oldSku) {
        // 主图替换
        if (oldSku.image && sku.image !== oldSku.image) {
          ossUrlsToDelete.push(oldSku.image);
        }
        // 多图替换：找出被移除的图片
        if (Array.isArray(oldSku.images)) {
          const oldImgs = oldSku.images as string[];
          const newImgs = new Set(sku.images || []);
          for (const oldImg of oldImgs) {
            if (oldImg && !newImgs.has(oldImg)) {
              ossUrlsToDelete.push(oldImg);
            }
          }
        }
      }
    }

    const operations: Prisma.PrismaPromise<any>[] = [];

    for (const sku of toUpdate) {
      operations.push(
        prisma.productSku.update({
          where: { id: sku.id! },
          data: {
            specs: sku.specs,
            price: sku.price,
            stock: sku.stock,
            image: sku.image || null,
            barcode: sku.barcode || null,
            taxRate: sku.taxRate ?? 13,
            status: sku.status !== false,
            techParams: sku.techParams !== undefined ? sku.techParams : undefined,
            images: sku.images !== undefined ? (sku.images?.length ? sku.images : Prisma.DbNull) : undefined,
            unit: sku.unit !== undefined ? (sku.unit || null) : undefined,
            minOrder: sku.minOrder !== undefined ? (sku.minOrder ?? null) : undefined,
          },
        })
      );
    }

    if (toCreate.length > 0) {
      operations.push(
        prisma.productSku.createMany({
          data: toCreate.map((sku) => ({
            productId,
            specs: sku.specs,
            price: sku.price,
            stock: sku.stock,
            image: sku.image || null,
            barcode: sku.barcode || null,
            taxRate: sku.taxRate ?? 13,
            status: sku.status !== false,
            techParams: sku.techParams || null,
            images: sku.images?.length ? sku.images : Prisma.DbNull,
            unit: sku.unit || null,
            minOrder: sku.minOrder ?? null,
          })),
        })
      );
    }

    if (toRemoveIds.length > 0) {
      const referencedSkus = await prisma.orderItem.findMany({
        where: { skuId: { in: toRemoveIds } },
        select: { skuId: true },
      });
      const referencedIds = new Set(referencedSkus.map((r) => r.skuId));

      const canDelete = toRemoveIds.filter((id) => !referencedIds.has(id));
      const mustSoftDelete = toRemoveIds.filter((id) => referencedIds.has(id));

      if (canDelete.length > 0) {
        operations.push(
          prisma.cart.deleteMany({ where: { skuId: { in: canDelete } } })
        );
        operations.push(
          prisma.productSku.deleteMany({ where: { id: { in: canDelete } } })
        );
      }

      if (mustSoftDelete.length > 0) {
        operations.push(
          prisma.productSku.updateMany({
            where: { id: { in: mustSoftDelete } },
            data: { status: false },
          })
        );
        operations.push(
          prisma.cart.deleteMany({ where: { skuId: { in: mustSoftDelete } } })
        );
      }
    }

    if (operations.length > 0) {
      await prisma.$transaction(operations);
    }

    // 异步清理被替换/删除的 SKU 图片 OSS 对象
    if (ossUrlsToDelete.length > 0) {
      tryBatchDeleteOssObjects(ossUrlsToDelete);
    }
  },

  async delete(id: string) {
    // 先获取商品完整数据，收集所有图片 URL
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        images: true,
        skus: true,
      },
    });

    if (product) {
      const imageUrls = collectProductImageUrls(product);
      // 异步清理 OSS 对象
      if (imageUrls.length > 0) {
        tryBatchDeleteOssObjects(imageUrls);
      }
    }

    const result = await prisma.product.delete({ where: { id } });

    // 发送 DELETE 事件
    emitProductEvent('DELETE', id);

    return result;
  },

  async batchUpdateStatus(ids: string[], status: ProductStatus) {
    const result = await prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { status },
    });

    // 批量发送事件：获取更新后的商品数据
    for (const id of ids) {
      try {
        const product = await prisma.product.findUnique({
          where: { id },
          include: {
            category: { select: { id: true, name: true } },
            skus: true,
            images: { orderBy: { sort: 'asc' } },
          },
        });
        if (product) {
          const esDoc = await buildESDocument(product);
          emitProductEvent('INDEX', id, esDoc);
        }
      } catch (err) {
        logger.error(`[ProductService] Failed to emit event for batch status update, product ${id}: ${(err as Error).message}`);
      }
    }

    return result;
  },

  async updateSkuTaxRate(productId: string, skuId: string, taxRate: number) {
    const sku = await prisma.productSku.findFirst({
      where: { id: skuId, productId },
    });
    if (!sku) return null;

    const updated = await prisma.productSku.update({
      where: { id: skuId },
      data: { taxRate },
    });

    // SKU 税率变更不影响 ES 文档，无需发事件
    return updated;
  },
};

// 导出 buildESDocument 供 reindex 使用
export { buildESDocument };

// ============ 商品导入草稿 ============

export interface ImportDraftDto {
  unit?: string;
  minOrder?: number;
  stock?: number;
  imageTransferStatus?: string;
  title: string;
  images: string[];
  price: number;
  variants?: {
    name: string;
    values: { value: string; image?: string }[];
  }[];
  description?: string; // HTML
  source: 'jd' | 'taobao' | 'tmall';
  sourceUrl: string;
  categoryId?: string;
}

export async function createImportDraft(data: ImportDraftDto) {
  const { title, images, price, variants, description, source, sourceUrl, categoryId, unit, minOrder, stock } = data;

  // 查找或使用默认分类
  let catId = categoryId;
  if (!catId) {
    // 使用"未分类"或第一个分类
    const defaultCat = await prisma.category.findFirst({
      where: { parentId: null },
      orderBy: { sort: 'asc' },
    });
    if (!defaultCat) {
      throw new Error('请先创建商品分类');
    }
    catId = defaultCat.id;
  }

  // 构建 SKU 数据
  let skusData: Array<{
    specs: Record<string, string>;
    price: number;
    stock: number;
    image?: string;
    status: boolean;
  }> = [];

  if (variants && variants.length > 0) {
    // 有规格变体：生成 SKU 组合
    // 例如 [{name:"颜色", values:[{value:"红"},{value:"蓝"}]}, {name:"尺码", values:[{value:"M"},{value:"L"}]}]
    // 生成笛卡尔积
    const specArrays = variants.map((v) =>
      v.values.map((val) => ({ specName: v.name, specValue: val.value, image: val.image }))
    );

    const combinations = cartesianProduct(specArrays);
    skusData = combinations.map((combo) => {
      const specs: Record<string, string> = {};
      let skuImage: string | undefined;
      for (const item of combo) {
        specs[item.specName] = item.specValue;
        if (item.image && !skuImage) skuImage = item.image;
      }
      return {
        specs,
        price,
        stock: stock || 99999,
        image: skuImage,
        status: true,
      };
    });
  } else {
    // 无规格：单 SKU
    skusData = [{
      specs: {},
      price,
      stock: 0,
      status: true,
    }];
  }

  // 构建商品图片数据
  const imagesData = images.map((url, idx) => ({
    url,
    sort: idx,
    type: 'MAIN' as const,
  }));

  // 创建草稿
  const product = await prisma.product.create({
    data: {
      name: title,
      categoryId: catId,
      description: '',
      detail: description || '',
      status: 'DRAFT',
      sourceUrl,
      sourcePlatform: source,
      imageTransferStatus: data.imageTransferStatus || 'pending',
      unit: unit || '件',
      minOrder: minOrder || 1,
      skus: {
        create: skusData.map((sku) => ({
          specs: sku.specs,
          price: sku.price,
          stock: sku.stock,
          image: sku.image,
          status: sku.status,
          taxRate: 13,
          unit: unit || '件',
          minOrder: minOrder || 1,
        })),
      },
      images: {
        create: imagesData,
      },
    },
    include: {
      skus: true,
      images: true,
    },
  });

  return product;
}

/**
 * 笛卡尔积
 */
function cartesianProduct<T>(arrays: T[][]): T[][] {
  if (arrays.length === 0) return [[]];
  return arrays.reduce<T[][]>(
    (acc, arr) => acc.flatMap((combo) => arr.map((item) => [...combo, item])),
    [[]]
  );
}
