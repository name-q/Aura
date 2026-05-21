import { PrismaClient, ProductStatus, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

export interface ProductListQuery {
  page?: number;
  pageSize?: number;
  keyword?: string;
  categoryId?: string;
  status?: ProductStatus;
}

export interface CreateProductDto {
  name: string;
  categoryId: string;
  brand?: string;
  description?: string;
  detail?: string;
  status?: ProductStatus;
  sort?: number;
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
  skus?: {
    id?: string; // 有 id 表示更新已有 SKU，无 id 表示新增
    specs: Record<string, string>;
    price: number;
    stock: number;
    image?: string;
    barcode?: string;
    taxRate?: number;
    status?: boolean;
    techParams?: any;
    images?: string[];
  }[];
  images?: {
    url: string;
    sort?: number;
    type?: 'MAIN' | 'DETAIL' | 'SKU';
  }[];
  // 以下字段前端可能传但不属于 Product 模型，忽略即可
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
    // 前端可能传布尔值(true=上架, false=下架)，转为枚举
    if (typeof data.status === 'boolean') {
      allowed.status = data.status ? 'ON_SALE' : 'OFF_SALE';
    } else {
      allowed.status = data.status;
    }
  }
  if (data.sort !== undefined) allowed.sort = data.sort;
  if (data.techParams !== undefined) allowed.techParams = data.techParams;
  if (data.tags !== undefined) allowed.tags = data.tags;
  return allowed;
}

// 判断字符串是否为 cuid 格式（简单判断：25位字母数字开头为c）
function isCuid(str: string): boolean {
  return /^c[a-z0-9]{24,}$/i.test(str);
}

export const productService = {
  async list(query: ProductListQuery) {
    const { page = 1, pageSize = 20, keyword, categoryId, status } = query;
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

  async create(data: CreateProductDto) {
    const { skus, images, categoryId, ...rest } = data;
    const productData = pickProductFields(rest) as any;

    return prisma.product.create({
      data: {
        ...productData,
        status: productData.status || 'DRAFT',
        category: { connect: { id: categoryId } },
        skus: {
          create: skus.map((sku) => ({
            specs: sku.specs,
            price: sku.price,
            stock: sku.stock,
            image: sku.image,
            barcode: sku.barcode,
            taxRate: sku.taxRate ?? 13,
            status: sku.status !== false,
            techParams: sku.techParams || null,
            images: sku.images?.length ? sku.images : Prisma.DbNull,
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

    // 2. SKU 更新：diff 策略（不暴力删除）
    if (skus) {
      await this.updateSkus(id, skus);
    }

    // 3. 图片更新：图片无外键引用，可以安全删除重建
    if (images) {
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
    }

    return this.getById(id);
  },

  /**
   * SKU diff 更新策略：
   * - 前端传的 SKU 有合法 id → 更新已有 SKU
   * - 前端传的 SKU 无 id 或 id 不是 cuid → 新增 SKU
   * - 数据库中有但前端没传的 SKU → 检查是否被订单引用
   *   - 未被引用：物理删除
   *   - 已被引用：软下架（status: false）
   */
  async updateSkus(
    productId: string,
    incomingSkus: UpdateProductDto['skus']
  ) {
    if (!incomingSkus) return;

    // 获取当前数据库中的 SKU
    const existingSkus = await prisma.productSku.findMany({
      where: { productId },
      select: { id: true },
    });
    const existingIds = new Set(existingSkus.map((s) => s.id));

    // 分类：更新 vs 新增
    const toUpdate: typeof incomingSkus = [];
    const toCreate: typeof incomingSkus = [];

    for (const sku of incomingSkus) {
      if (sku.id && isCuid(sku.id) && existingIds.has(sku.id)) {
        toUpdate.push(sku);
      } else {
        toCreate.push(sku);
      }
    }

    // 找出需要移除的 SKU（数据库有但前端没传的）
    const incomingIds = new Set(
      incomingSkus.filter((s) => s.id && isCuid(s.id)).map((s) => s.id!)
    );
    const toRemoveIds = existingSkus
      .filter((s) => !incomingIds.has(s.id))
      .map((s) => s.id);

    // 执行更新
    const operations: Prisma.PrismaPromise<any>[] = [];

    // 更新已有 SKU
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
          },
        })
      );
    }

    // 新增 SKU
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
          })),
        })
      );
    }

    // 处理需要移除的 SKU
    if (toRemoveIds.length > 0) {
      // 查询哪些 SKU 被订单引用
      const referencedSkus = await prisma.orderItem.findMany({
        where: { skuId: { in: toRemoveIds } },
        select: { skuId: true },
      });
      const referencedIds = new Set(referencedSkus.map((r) => r.skuId));

      const canDelete = toRemoveIds.filter((id) => !referencedIds.has(id));
      const mustSoftDelete = toRemoveIds.filter((id) => referencedIds.has(id));

      // 物理删除未被引用的 SKU（先清理购物车引用）
      if (canDelete.length > 0) {
        operations.push(
          prisma.cart.deleteMany({ where: { skuId: { in: canDelete } } })
        );
        operations.push(
          prisma.productSku.deleteMany({ where: { id: { in: canDelete } } })
        );
      }

      // 软下架已被引用的 SKU
      if (mustSoftDelete.length > 0) {
        operations.push(
          prisma.productSku.updateMany({
            where: { id: { in: mustSoftDelete } },
            data: { status: false },
          })
        );
        // 清理这些 SKU 的购物车条目（已下架不应留在购物车）
        operations.push(
          prisma.cart.deleteMany({ where: { skuId: { in: mustSoftDelete } } })
        );
      }
    }

    // 事务执行所有操作
    if (operations.length > 0) {
      await prisma.$transaction(operations);
    }
  },

  async delete(id: string) {
    return prisma.product.delete({ where: { id } });
  },

  async batchUpdateStatus(ids: string[], status: ProductStatus) {
    return prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { status },
    });
  },

  async updateSkuTaxRate(productId: string, skuId: string, taxRate: number) {
    // 确认 SKU 属于该商品
    const sku = await prisma.productSku.findFirst({
      where: { id: skuId, productId },
    });
    if (!sku) return null;

    return prisma.productSku.update({
      where: { id: skuId },
      data: { taxRate },
    });
  },
};
