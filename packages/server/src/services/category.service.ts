import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface CreateCategoryDto {
  name: string;
  parentId?: string;
  icon?: string;
  image?: string;
  sort?: number;
  status?: boolean;
}

export interface ReorderDto {
  id: string;
  sort: number;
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

  /** 获取分类的层级深度（1=一级，2=二级，3=三级） */
  async getDepth(categoryId: string): Promise<number> {
    let depth = 0;
    let currentId: string | null = categoryId;
    while (currentId) {
      depth++;
      const cat: { parentId: string | null } | null = await prisma.category.findUnique({
        where: { id: currentId },
        select: { parentId: true },
      });
      currentId = cat?.parentId ?? null;
    }
    return depth;
  },

  /** 获取分类的最大子树深度 */
  async getMaxChildDepth(categoryId: string): Promise<number> {
    const children = await prisma.category.findMany({
      where: { parentId: categoryId },
      select: { id: true },
    });
    if (children.length === 0) return 0;
    const depths = await Promise.all(
      children.map(async (c) => 1 + await this.getMaxChildDepth(c.id))
    );
    return Math.max(...depths);
  },

  async create(data: CreateCategoryDto) {
    // 名称长度校验
    if (!data.name || data.name.trim().length === 0) {
      throw new Error('分类名称不能为空');
    }
    if (data.name.length > 50) {
      throw new Error('分类名称不能超过50个字符');
    }

    // 层级限制校验：最多3级
    if (data.parentId) {
      const parentDepth = await this.getDepth(data.parentId);
      if (parentDepth >= 3) {
        throw new Error('最多只能创建3级分类');
      }
    }

    return prisma.category.create({ data });
  },

  async update(id: string, data: Partial<CreateCategoryDto>) {
    // 名称长度校验
    if (data.name !== undefined) {
      if (!data.name || data.name.trim().length === 0) {
        throw new Error('分类名称不能为空');
      }
      if (data.name.length > 50) {
        throw new Error('分类名称不能超过50个字符');
      }
    }

    // 如果修改了父级，校验层级
    if (data.parentId !== undefined) {
      if (data.parentId) {
        // 不能将自己设为自己的子级
        if (data.parentId === id) {
          throw new Error('不能将分类设为自己的子级');
        }
        const parentDepth = await this.getDepth(data.parentId);
        const childDepth = await this.getMaxChildDepth(id);
        if (parentDepth + 1 + childDepth > 3) {
          throw new Error('移动后层级超过3级限制');
        }
      }
    }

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

  /** 批量更新排序 */
  async reorder(items: ReorderDto[]) {
    await prisma.$transaction(
      items.map((item) =>
        prisma.category.update({
          where: { id: item.id },
          data: { sort: item.sort },
        })
      )
    );
  },
};
