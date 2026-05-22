import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

export interface TemplateListQuery {
  page?: number;
  pageSize?: number;
  keyword?: string;
}

export interface CreateTemplateDto {
  name: string;
  description?: string;
  thumbnail?: string;
  modules: any[];
}

export interface UpdateTemplateDto {
  name?: string;
  description?: string;
  thumbnail?: string;
}

export const templateService = {
  // 列表
  async list(query: TemplateListQuery) {
    const { page = 1, pageSize = 20, keyword } = query;
    const where: Prisma.HomeTemplateWhereInput = {};

    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    const [list, total] = await Promise.all([
      prisma.homeTemplate.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.homeTemplate.count({ where }),
    ]);

    return { list, total, page, pageSize };
  },

  // 详情
  async getById(id: string) {
    return prisma.homeTemplate.findUnique({ where: { id } });
  },

  // 创建（从当前装修配置保存为模板）
  async create(dto: CreateTemplateDto) {
    return prisma.homeTemplate.create({
      data: {
        name: dto.name,
        description: dto.description,
        thumbnail: dto.thumbnail,
        modules: dto.modules,
      },
    });
  },

  // 更新
  async update(id: string, dto: UpdateTemplateDto) {
    return prisma.homeTemplate.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.thumbnail !== undefined && { thumbnail: dto.thumbnail }),
      },
    });
  },

  // 删除（使用中的模板不允许删除）
  async delete(id: string) {
    const template = await prisma.homeTemplate.findUnique({ where: { id } });
    if (!template) throw new Error('模板不存在');
    if (template.isActive) throw new Error('当前使用中的模板不允许删除');
    return prisma.homeTemplate.delete({ where: { id } });
  },

  // 应用模板（将模板modules写入当前PageConfig）
  async apply(templateId: string) {
    const template = await prisma.homeTemplate.findUnique({ where: { id: templateId } });
    if (!template) throw new Error('模板不存在');

    // 找到当前已发布的首页配置，或第一个配置
    let pageConfig = await prisma.pageConfig.findFirst({
      where: { status: 'PUBLISHED' },
    });
    if (!pageConfig) {
      pageConfig = await prisma.pageConfig.findFirst({
        orderBy: { updatedAt: 'desc' },
      });
    }

    if (!pageConfig) {
      // 没有配置则创建一个
      pageConfig = await prisma.pageConfig.create({
        data: {
          name: '首页',
          modules: template.modules as any,
          status: 'DRAFT',
        },
      });
    } else {
      // 更新现有配置
      await prisma.pageConfig.update({
        where: { id: pageConfig.id },
        data: {
          modules: template.modules as any,
          status: 'DRAFT',
        },
      });
    }

    // 标记当前模板为活跃
    await prisma.$transaction([
      prisma.homeTemplate.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      }),
      prisma.homeTemplate.update({
        where: { id: templateId },
        data: { isActive: true },
      }),
    ]);

    return pageConfig;
  },

  // 复制模板
  async duplicate(id: string) {
    const template = await prisma.homeTemplate.findUnique({ where: { id } });
    if (!template) throw new Error('模板不存在');

    return prisma.homeTemplate.create({
      data: {
        name: `${template.name} (副本)`,
        description: template.description,
        thumbnail: template.thumbnail,
        modules: template.modules as any,
        isActive: false,
      },
    });
  },
};
