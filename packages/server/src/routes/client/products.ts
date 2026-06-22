import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { success, fail, paginated } from '../../utils/response.js';
import { qn } from '../../utils/query.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/client/products/categories - 分类列表（树形）
// 注意：放在 /:id 前面避免路由冲突
router.get('/categories', async (_req: Request, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      where: { status: true },
      orderBy: { sort: 'asc' },
    });

    // 构建树形结构
    const tree = buildCategoryTree(categories);
    return success(res, tree);
  } catch (e: any) {
    return fail(res, e.message || '获取分类失败', 500);
  }
});

// GET /api/client/products/hot - 热门商品（按销量排序）
router.get('/hot', async (req: Request, res: Response) => {
  try {
    const limit = qn(req.query.limit, 10);

    const products = await prisma.product.findMany({
      where: { status: 'ON_SALE' },
      include: {
        category: { select: { id: true, name: true } },
        images: {
          where: { type: 'MAIN' },
          orderBy: { sort: 'asc' },
          take: 1,
        },
        skus: {
          where: { status: true },
          orderBy: { price: 'asc' },
          take: 1,
        },
        _count: { select: { skus: true } },
      },
      orderBy: { salesCount: 'desc' },
      take: limit,
    });

    const list = products.map(formatProduct);
    return success(res, list);
  } catch (e: any) {
    return fail(res, e.message || '获取热门商品失败', 500);
  }
});

// GET /api/client/products/new - 新品上架（按创建时间排序）
router.get('/new', async (req: Request, res: Response) => {
  try {
    const limit = qn(req.query.limit, 10);

    const products = await prisma.product.findMany({
      where: { status: 'ON_SALE' },
      include: {
        category: { select: { id: true, name: true } },
        images: {
          where: { type: 'MAIN' },
          orderBy: { sort: 'asc' },
          take: 1,
        },
        skus: {
          where: { status: true },
          orderBy: { price: 'asc' },
          take: 1,
        },
        _count: { select: { skus: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    const list = products.map(formatProduct);
    return success(res, list);
  } catch (e: any) {
    return fail(res, e.message || '获取新品列表失败', 500);
  }
});

// GET /api/client/products - 商品列表
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = qn(req.query.page, 1);
    const pageSize = qn(req.query.pageSize, 20);
    const keyword = req.query.keyword as string | undefined;
    const categoryId = req.query.categoryId as string | undefined;
    const sortBy = req.query.sortBy as string | undefined;
    const sort = (req.query.sort as string | undefined) || sortBy; // 兼容 sort 和 sortBy 两个参数名

    const where: Prisma.ProductWhereInput = {
      status: 'ON_SALE',
    };

    // 关键词搜索
    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { brand: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
        { tags: { array_contains: [keyword] } },
      ];
    }

    // 分类筛选（支持父分类查询子分类下的商品）
    if (categoryId) {
      const childCategories = await prisma.category.findMany({
        where: { parentId: categoryId, status: true },
        select: { id: true },
      });
      const categoryIds = [categoryId, ...childCategories.map((c) => c.id)];
      where.categoryId = { in: categoryIds };
    }

    // 排序
    let orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ sort: 'desc' }, { createdAt: 'desc' }];
    if (sort === 'sales') {
      orderBy = [{ salesCount: 'desc' }];
    } else if (sort === 'newest') {
      orderBy = [{ createdAt: 'desc' }];
    }
    // price_asc / price_desc 需要在应用层处理（因为价格在 SKU 表）

    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true } },
          images: {
            where: { type: 'MAIN' },
            orderBy: { sort: 'asc' },
            take: 1,
          },
          skus: {
            where: { status: true },
            orderBy: { price: 'asc' },
          },
        },
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    // 格式化列表数据
    let list = items.map((p) => ({
      id: p.id,
      name: p.name,
      brand: p.brand,
      images: p.images.map((img) => img.url),
      price: p.skus[0]?.price?.toString() || '0',
      maxPrice: p.skus.length > 1 ? p.skus[p.skus.length - 1]?.price?.toString() : undefined,
      stock: p.skus[0]?.stock ?? 0,
      skuId: p.skus[0]?.id || p.id,
      skuCount: p.skus.length,
      salesCount: p.salesCount,
      category: p.category?.name || '',
      categoryId: p.categoryId,
      tags: p.tags || [],
    unit: p.unit || '件',
      minOrder: p.minOrder || 1,
    }));

    // 价格排序（应用层）
    if (sort === 'price_asc') {
      list.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
    } else if (sort === 'price_desc') {
      list.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
    }

    return paginated(res, list, total, page, pageSize);
  } catch (e: any) {
    return fail(res, e.message || '获取商品列表失败', 500);
  }
});

// POST /api/client/products/by-ids - 批量获取商品（用于首页装修手动选择）
router.post("/by-ids", async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return success(res, []);
    }
    const products = await prisma.product.findMany({
      where: { id: { in: ids.slice(0, 50) }, status: "ON_SALE" },
      include: {
        images: { orderBy: { sort: "asc" }, take: 1 },
        skus: { where: { status: true }, orderBy: { price: "asc" }, take: 1 },
      },
    });
    // 按传入顺序排列
    const map = new Map(products.map((p) => [p.id, p]));
    const sorted = ids.map((id: string) => map.get(id)).filter(Boolean);
    return success(
      res,
      sorted.map((p: any) => ({
        id: p.id,
        name: p.name,
        price: p.skus[0]?.price?.toString() || "0",
        originalPrice: p.originalPrice?.toString() || null,
        images: p.images.map((img: any) => img.url),
        tags: p.tags || [],
    unit: p.unit || '件',
    minOrder: p.minOrder || 1,        description: p.description || "",
        stock: p.skus[0]?.stock ?? 0,
      }))
    );
  } catch (err) {
    return fail(res, "获取商品失败", 500);
  }
});

// GET /api/client/products/:id - 商品详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id, status: 'ON_SALE' },
      include: {
        category: { select: { id: true, name: true } },
        skus: { where: { status: true }, orderBy: { price: 'asc' } },
        images: { orderBy: { sort: 'asc' } },
      },
    });

    if (!product) {
      return fail(res, '商品不存在或已下架', 404, 404);
    }

    return success(res, {
      id: product.id,
      name: product.name,
      brand: product.brand,
      description: product.description,
      detail: product.detail,
      techParams: product.techParams,
      tags: product.tags,
      salesCount: product.salesCount,
      unit: product.unit || '件',
      minOrder: product.minOrder || 1,      category: product.category,
      images: product.images.map((img) => ({
        id: img.id,
        url: img.url,
        type: img.type,
      })),
      skus: product.skus.map((sku) => ({
        id: sku.id,
        specs: sku.specs,
        price: sku.price.toString(),
        stock: sku.stock,
        image: sku.image,
        images: sku.images,
        techParams: sku.techParams,
        unit: sku.unit ?? product.unit ?? '件',
        minOrder: sku.minOrder ?? product.minOrder ?? 1,
      })),
    });
  } catch (e: any) {
    return fail(res, e.message || '获取商品详情失败', 500);
  }
});

// 格式化商品列表项（统一返回 images 数组）
function formatProduct(p: any) {
  const sku = p.skus?.[0];
  return {
    id: p.id,
    name: p.name,
    images: p.images.map((img: any) => img.url),
    price: sku?.price?.toString() || '0',
    stock: sku?.stock ?? 0,
    skuId: sku?.id || p.id,
    skuCount: p._count?.skus ?? p.skus?.length ?? 1,
    salesCount: p.salesCount,
    category: p.category?.name || '',
    categoryId: p.categoryId,
    tags: p.tags || [],
    unit: p.unit || '件',
    minOrder: p.minOrder || 1,
  };
}

// 构建分类树
function buildCategoryTree(categories: any[]) {
  const map = new Map<string, any>();
  const roots: any[] = [];

  categories.forEach((cat) => {
    map.set(cat.id, { ...cat, children: [] });
  });

  categories.forEach((cat) => {
    const node = map.get(cat.id)!;
    if (cat.parentId && map.has(cat.parentId)) {
      map.get(cat.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

export default router;
