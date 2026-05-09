import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface CreateCategoryDto {
  name: string;
  parentId?: string;
  icon?: string;
  sort?: number;
  status?: boolean;
}

export const categoryService = {
  async list() {
    const categories = await prisma.category.findMany({
      orderBy: [{ sort: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { products: true } },
      },
    });
    return categories;
  },

  async tree() {
    const categories = await prisma.category.findMany({
      orderBy: [{ sort: 'asc' }],
      include: {
        _count: { select: { products: true, children: true } },
      },
    });

    // 构建树形结构
    const map = new Map<string, any>();
    const roots: any[] = [];

    categories.forEach((cat) => {
      map.set(cat.id, { ...cat, children: [] });
    });

    categories.forEach((cat) => {
      const node = map.get(cat.id);
      if (cat.parentId && map.has(cat.parentId)) {
        map.get(cat.parentId).children.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  },

  async create(data: CreateCategoryDto) {
    return prisma.category.create({ data });
  },

  async update(id: string, data: Partial<CreateCategoryDto>) {
    return prisma.category.update({ where: { id }, data });
  },

  async delete(id: string) {
    // 检查是否有子分类
    const children = await prisma.category.count({ where: { parentId: id } });
    if (children > 0) {
      throw new Error('该分类下有子分类，无法删除');
    }
    // 检查是否有商品
    const products = await prisma.product.count({ where: { categoryId: id } });
    if (products > 0) {
      throw new Error('该分类下有商品，无法删除');
    }
    return prisma.category.delete({ where: { id } });
  },
};
