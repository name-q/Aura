import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';

const prisma = new PrismaClient();

interface AreaItem {
  n: string; // name
  i: number; // code (numeric)
  p: number; // parent code (0 = top level)
  y: string; // pinyin initial
}

function getLevel(code: number): number {
  const str = String(code);
  if (str.length <= 2) return 1; // 省
  if (str.length <= 4) return 2; // 市
  if (str.length <= 6) return 3; // 区
  return 4; // 街道
}

async function main() {
  console.log('🌍 开始导入地区数据...');

  // 读取数据源文件
  const filePath = '/Users/apple/Downloads/area_format_array.level4.js';
  const raw = readFileSync(filePath, 'utf-8');

  // 提取 data 数组 - 匹配 var data=[...]; 模式
  const dataMatch = raw.match(/var\s+data\s*=\s*(\[[\s\S]*?\]);\s*(?:return|var|\n)/);
  if (!dataMatch) {
    throw new Error('无法从源文件中提取 data 数组');
  }

  // 解析 JSON（数据中的 key 没有引号，用 Function 执行）
  const data: AreaItem[] = new Function(`return ${dataMatch[1]}`)();
  console.log(`📄 源文件共 ${data.length} 条记录`);

  // 只取前3级（省/市/区），跳过街道
  const regions: { code: string; name: string; parentCode: string | null; level: number; pinyin: string | null }[] = [];

  // 建立编码到 code 字符串的映射，用于查找父级
  const codeMap = new Map<number, string>();

  for (const item of data) {
    const level = getLevel(item.i);
    if (level > 3) continue; // 跳过街道级别

    const code = String(item.i);
    const parentCode = item.p === 0 ? null : String(item.p);
    
    codeMap.set(item.i, code);

    regions.push({
      code,
      name: item.n,
      parentCode,
      level,
      pinyin: item.y || null,
    });
  }

  console.log(`📊 解析完成：共 ${regions.length} 条地区数据`);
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
