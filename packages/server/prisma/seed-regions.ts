import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const prisma = new PrismaClient();

interface RegionItem {
  code: string;
  name: string;
  parentCode: string | null;
  level: number;
  pinyin: string | null;
}

async function main() {
  console.log('🌍 开始导入地区数据...');

  // 读取项目内的 regions.json 数据文件
  const dataPath = resolve(dirname(fileURLToPath(import.meta.url)), 'data/regions.json');
  const regions: RegionItem[] = JSON.parse(readFileSync(dataPath, 'utf-8'));

  console.log(`📊 数据文件共 ${regions.length} 条地区数据`);
  console.log(`   省级: ${regions.filter(r => r.level === 1).length}`);
  console.log(`   市级: ${regions.filter(r => r.level === 2).length}`);
  console.log(`   区级: ${regions.filter(r => r.level === 3).length}`);

  // 清空旧数据
  await prisma.region.deleteMany();
  console.log('🗑️  已清空旧数据');

  // 批量插入（分批，每批 500 条）
  const batchSize = 500;
  for (let i = 0; i < regions.length; i += batchSize) {
    const batch = regions.slice(i, i + batchSize);
    await prisma.region.createMany({ data: batch });
    console.log(`   ✅ 已插入 ${Math.min(i + batchSize, regions.length)}/${regions.length}`);
  }

  console.log('🎉 地区数据导入完成！');

  // 验证
  const count = await prisma.region.count();
  const provinces = await prisma.region.findMany({ where: { level: 1 }, take: 5 });
  console.log(`\n📋 验证：数据库共 ${count} 条记录`);
  console.log('   前5个省份:', provinces.map(p => `${p.name}(${p.code})`).join(', '));
}

main()
  .catch((e) => {
    console.error('❌ 导入失败:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
