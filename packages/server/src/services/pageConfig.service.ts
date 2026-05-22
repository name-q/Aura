import { PrismaClient, PageStatus, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

export interface PageConfigListQuery {
  page?: number;
  pageSize?: number;
  status?: PageStatus;
  keyword?: string;
}

export interface CreatePageConfigDto {
  name: string;
  modules?: any[];
}

export interface UpdatePageConfigDto {
  name?: string;
  modules?: any[];
}

export const pageConfigService = {
  // 列表
  async list(query: PageConfigListQuery) {
    const { page = 1, pageSize = 20, status, keyword } = query;
    const where: Prisma.PageConfigWhereInput = {};

    if (status) where.status = status;
    if (keyword) {
      where.name = { contains: keyword, mode: 'insensitive' };
    }

    const [list, total] = await Promise.all([
      prisma.pageConfig.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.pageConfig.count({ where }),
    ]);

    return { list, total, page, pageSize };
  },

  // 详情
  async getById(id: string) {
    return prisma.pageConfig.findUnique({ where: { id } });
  },

  // 创建
  async create(dto: CreatePageConfigDto) {
    return prisma.pageConfig.create({
      data: {
        name: dto.name,
        modules: dto.modules || [],
      },
    });
  },

  // 更新（保存草稿）
  async update(id: string, dto: UpdatePageConfigDto) {
    return prisma.pageConfig.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.modules !== undefined && { modules: dto.modules }),
        status: 'DRAFT',
      },
    });
  },

  // 发布
  async publish(id: string, operator: string) {
    return prisma.$transaction(async (tx) => {
      // 获取当前配置
      const config = await tx.pageConfig.findUnique({ where: { id } });
      if (!config) throw new Error('页面配置不存在');

      // 将其他已发布的首页配置设为草稿
      await tx.pageConfig.updateMany({
        where: { status: 'PUBLISHED', id: { not: id } },
        data: { status: 'DRAFT' },
      });

      // 更新当前配置为已发布，版本号+1
      const newVersion = config.version + 1;
      const updated = await tx.pageConfig.update({
        where: { id },
        data: {
          status: 'PUBLISHED',
          version: newVersion,
          publishedAt: new Date(),
        },
      });

      // 创建版本快照
      await tx.pageVersion.create({
        data: {
          pageId: id,
          version: newVersion,
          name: `v${newVersion} 发布`,
          modules: config.modules as any,
          operator,
        },
      });

      // 自动保存/更新为活跃模板
      const activeTemplate = await tx.homeTemplate.findFirst({ where: { isActive: true } });
      if (activeTemplate) {
        // 更新现有活跃模板的modules
        await tx.homeTemplate.update({
          where: { id: activeTemplate.id },
          data: { modules: config.modules as any },
        });
      } else {
        // 首次发布，创建一个活跃模板
        await tx.homeTemplate.create({
          data: {
            name: `首页模板 v${newVersion}`,
            description: '自动保存的发布模板',
            modules: config.modules as any,
            isActive: true,
          },
        });
      }

      return updated;
    });
  },

  // 版本列表
  async getVersions(pageId: string, page = 1, pageSize = 20) {
    const [list, total] = await Promise.all([
      prisma.pageVersion.findMany({
        where: { pageId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.pageVersion.count({ where: { pageId } }),
    ]);

    return { list, total, page, pageSize };
  },

  // 恢复版本
  async restoreVersion(pageId: string, versionId: string) {
    const version = await prisma.pageVersion.findFirst({
      where: { id: versionId, pageId },
    });
    if (!version) throw new Error('版本不存在');

    return prisma.pageConfig.update({
      where: { id: pageId },
      data: {
        modules: version.modules as any,
        status: 'DRAFT',
      },
    });
  },

  // C端获取已发布的首页配置
  async getPublishedHome() {
    return prisma.pageConfig.findFirst({
      where: { status: 'PUBLISHED' },
      select: {
        id: true,
        name: true,
        modules: true,
        version: true,
        publishedAt: true,
      },
    });
  },
};
