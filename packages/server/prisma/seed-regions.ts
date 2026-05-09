import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';

const prisma = new PrismaClient();

interface AreaNode {
  n: string; // name
  y: string; // pinyin initial
  c?: Record<string, AreaNode>; // children
}

type AreaData = Record<string, AreaNode>;

async function main() {
  console.log('🌍 开始导入地区数据...');

  // 读取数据源文件
  const filePath = '/Users/apple/Downloads/area_format_object.level4.js';
  const raw = readFileSync(filePath, 'utf-8');

  // 提取 data 对象
  const dataMatch = raw.match(/var\s+data\s*=\s*(\{[\s\S]*?\});\s*(?:var|function|return|\n\s*\n)/);
  if (!dataMatch) {
    throw new Error('无法从源文件中提取 data 对象');
  }

  const data: AreaData = new Function(`return ${dataMatch[1]}`)();

  const regions: { code: string; name: string; parentCode: string | null; level: number; pinyin: string | null }[] = [];

  // 使用 Map 去重（保留第一个出现的）
  const codeSet = new Set<string>();

  // 遍历省级
  for (const [provinceFullCode, province] of Object.entries(data)) {
    // 省级编码：取前2位
    const provinceCode = provinceFullCode.substring(0, 2);
    if (!codeSet.has(provinceCode)) {
      codeSet.add(provinceCode);
      regions.push({
        code: provinceCode,
        name: province.n,
        parentCode: null,
        level: 1,
        pinyin: province.y || null,
      });
    }

    // 遍历市级
    if (province.c) {
      for (const [cityFullCode, city] of Object.entries(province.c)) {
        // 市级编码：使用完整4位编码（原始 code 前4位）
        // 对于省直辖县级市（如海南各市县），使用完整6位编码避免冲突
        let cityCode = cityFullCode.substring(0, 4);
        if (codeSet.has(cityCode)) {
          // 冲突时使用完整6位编码
          cityCode = cityFullCode.substring(0, 6);
        }
        if (!codeSet.has(cityCode)) {
          codeSet.add(cityCode);
          regions.push({
            code: cityCode,
            name: city.n,
            parentCode: provinceCode,
            level: 2,
            pinyin: city.y || null,
          });
        }

        // 遍历区级（只取6位编码的，跳过街道级别）
        if (city.c) {
          for (const [districtFullCode, district] of Object.entries(city.c)) {
            if (districtFullCode.length === 6) {
              const districtCode = districtFullCode;
              if (!codeSet.has(districtCode)) {
                codeSet.add(districtCode);
                regions.push({
                  code: districtCode,
                  name: district.n,
                  parentCode: cityCode,
                  level: 3,
                  pinyin: district.y || null,
                });
              }
            }
          }
        }
      }
    }
  }

  console.log(`📊 解析完成：共 ${regions.length} 条地区数据`);
  console.log(`   省级: ${regions.filter(r => r.level === 1).length}`);
  console.log(`   市级: ${regions.filter(r => r.level === 2).length}`);
  console.log(`   区级: ${regions.filter(r => r.level === 3).length}`);

  // 清空旧数据
  await prisma.region.deleteMany();

  // 批量插入（分批，每批 500 条）
  const batchSize = 500;
  for (let i = 0; i < regions.length; i += batchSize) {
    const batch = regions.slice(i, i + batchSize);
    await prisma.region.createMany({ data: batch });
    console.log(`   ✅ 已插入 ${Math.min(i + batchSize, regions.length)}/${regions.length}`);
  }

  console.log('🎉 地区数据导入完成！');
}

main()
  .catch((e) => {
    console.error('❌ 导入失败:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
