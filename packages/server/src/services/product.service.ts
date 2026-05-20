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
  }[];
  images?: {
    url: string;
    sort?: number;
    type?: 'MAIN' | 'DETAIL' | 'SKU';
  }[];
}

export interface UpdateProductDto extends Partial<CreateProductDto> {}

// Product 模型允许的直接更新字段
function pickProductFields(data: Record<string, any>) {
  const allowed: Record<string, any> = {};
  if (data.name !== undefined) allowed.name = data.name;
  if (data.brand !== undefined) allowed.brand = data.brand;
  if (data.description !== undefined) allowed.description = data.description;
  if (data.detail !== undefined) allowed.detail = data.detail;
  if (data.status !== undefined) {
    // 前端传布尔值(true=上架, false=下架)，转为枚举
    if (typeof data.status === 'boolean') {
      allowed.status = data.status ? 'ON_SALE' : 'OFF_SALE';
    } else {
      allowed.status = data.status;
    }
  }
  if (data.sort !== undefined) allowed.sort = data.sort;
  return allowed;
}

export const productService = {
  async list(query: ProductListQuery) {
    const { page = 1, pageSize = 20, keyword, categoryId, status } = query;
    const where: Prisma.ProductWhereInput = {};

    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { brand: { contains: keyword, mode: 'insensitive' } },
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

    // 更新商品基本信息
    const product = await prisma.product.update({
      where: { id },
      data: {
        ...productData,
        ...(categoryId && { category: { connect: { id: categoryId } } }),
      },
    });

    // 如果传了 skus，先删后建
    if (skus) {
      await prisma.productSku.deleteMany({ where: { productId: id } });
      await prisma.productSku.createMany({
        data: skus.map((sku) => ({
          productId: id,
          specs: sku.specs,
          price: sku.price,
          stock: sku.stock,
          image: sku.image,
          barcode: sku.barcode,
          taxRate: sku.taxRate ?? 13,
        })),
      });
    }

    // 如果传了 images，先删后建
    if (images) {
      await prisma.productImage.deleteMany({ where: { productId: id } });
      await prisma.productImage.createMany({
        data: images.map((img, idx) => ({
          productId: id,
          url: img.url,
          sort: img.sort ?? idx,
          type: img.type || 'MAIN',
        })),
      });
    }

    return this.getById(id);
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
