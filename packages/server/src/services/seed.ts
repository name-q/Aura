import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * 应用启动时自动检测并导入必要的种子数据
 */
export async function autoSeed() {
  const prisma = new PrismaClient();
  try {
    await seedRegions(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

async function seedRegions(prisma: PrismaClient) {
  try {
    const count = await prisma.region.count();
    if (count > 0) return; // 已有数据，跳过

    // 查找 regions.json: 生产环境在 /app/prisma/data/, 开发环境在相对路径
    const possiblePaths = [
      path.resolve('/app/prisma/data/regions.json'),
      path.resolve(__dirname, '../../prisma/data/regions.json'),
    ];

    let dataPath: string | null = null;
    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        dataPath = p;
        break;
      }
    }

    if (!dataPath) {
      logger.warn('⚠️  regions.json not found, skipping region seed');
      return;
    }

    const regions = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
    logger.info(`🌍 Auto-seeding ${regions.length} regions...`);

    const batchSize = 500;
    for (let i = 0; i < regions.length; i += batchSize) {
      const batch = regions.slice(i, i + batchSize);
      await prisma.region.createMany({ data: batch });
    }

    logger.info(`✅ Regions seeded: ${regions.length} records`);
  } catch (err) {
    logger.warn(`⚠️  Region seed failed: ${(err as Error).message}`);
  }
}
