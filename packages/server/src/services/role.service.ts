import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface CreateRoleDto {
  name: string;
  description?: string;
  permissions?: string[];
}

export interface UpdateRoleDto {
  name?: string;
  description?: string;
  permissions?: string[];
}

export const roleService = {
  async list() {
    return prisma.role.findMany({
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { users: true } } },
    });
  },

  async getById(id: string) {
    return prisma.role.findUnique({ where: { id } });
  },

  async create(data: CreateRoleDto) {
    return prisma.role.create({
      data: {
        name: data.name,
        description: data.description,
        permissions: data.permissions || [],
      },
    });
  },

  async update(id: string, data: UpdateRoleDto) {
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) throw new Error('角色不存在');
    if (role.isSystem && data.name && data.name !== role.name) {
      throw new Error('系统内置角色不可修改名称');
    }

    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.permissions !== undefined) updateData.permissions = data.permissions;

    return prisma.role.update({ where: { id }, data: updateData });
  },

  async delete(id: string) {
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) throw new Error('角色不存在');
    if (role.isSystem) throw new Error('系统内置角色不可删除');

    // 检查是否有用户使用该角色
    const userCount = await prisma.user.count({ where: { roleId: id } });
    if (userCount > 0) {
      throw new Error('该角色下有用户，无法删除');
    }

    return prisma.role.delete({ where: { id } });
  },
};
