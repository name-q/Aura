import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface SettingItem {
  key: string;
  value: string;
  group?: string;
}

export const settingService = {
  /** 获取所有配置，按 group 分组返回 */
  async getAll() {
    const configs = await prisma.systemConfig.findMany({
      orderBy: { key: 'asc' },
    });

    const grouped: Record<string, Record<string, string>> = {};
    for (const item of configs) {
      if (!grouped[item.group]) grouped[item.group] = {};
      grouped[item.group][item.key] = item.value;
    }
    return grouped;
  },

  /** 按 group 获取配置 */
  async getByGroup(group: string) {
    const configs = await prisma.systemConfig.findMany({
      where: { group },
      orderBy: { key: 'asc' },
    });

    const result: Record<string, string> = {};
    for (const item of configs) {
      result[item.key] = item.value;
    }
    return result;
  },

  /** 获取单个配置 */
  async get(key: string) {
    const config = await prisma.systemConfig.findUnique({ where: { key } });
    return config?.value ?? null;
  },

  /** 批量更新配置（upsert） */
  async batchUpdate(items: SettingItem[]) {
    const operations = items.map((item) =>
      prisma.systemConfig.upsert({
        where: { key: item.key },
        update: { value: item.value, group: item.group || 'general' },
        create: { key: item.key, value: item.value, group: item.group || 'general' },
      })
    );

    await prisma.$transaction(operations);
    return { updated: items.length };
  },
};
