/**
 * 全量同步 PG 商品数据到 ES
 * 用法: cd packages/server && DATABASE_URL="postgresql://postgres:postgres@localhost:5433/aura_shop" npx tsx scripts/sync-products-to-es.ts
 */
import { Client } from '@elastic/elasticsearch';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const INDEX_NAME = 'aura_products';
const ES_URL = process.env.ES_URL || 'http://localhost:9200';
const BATCH_SIZE = 100;

const es = new Client({ node: ES_URL });
const prisma = new PrismaClient();

async function getCategoryPath(categoryId: string): Promise<{ name: string; path: string[] }> {
  const parts: string[] = [];
  let current = await prisma.category.findUnique({ where: { id: categoryId } });
  while (current) {
    parts.unshift(current.name);
    if (current.parentId) {
      current = await prisma.category.findUnique({ where: { id: current.parentId } });
    } else {
      break;
    }
  }
  return { name: parts[parts.length - 1] || '', path: parts };
}

async function buildDoc(product: any) {
  const { name: categoryName, path: categoryPath } = await getCategoryPath(product.categoryId);
  const skus = product.skus || [];
  const activePrices = skus.filter((s: any) => s.status !== false).map((s: any) => Number(s.price));
  const price = activePrices.length > 0 ? Math.min(...activePrices) : 0;
  const maxPrice = activePrices.length > 0 ? Math.max(...activePrices) : 0;
  const stock = skus.reduce((sum: number, s: any) => sum + (s.status !== false ? (s.stock || 0) : 0), 0);

  const mainImage = product.images?.find((img: any) => img.type === 'MAIN');
  const image = mainImage?.url || product.images?.[0]?.url || '';
  const tags: string[] = Array.isArray(product.tags) ? product.tags : [];
  const suggestInput = [product.name, product.brand, ...tags].filter(Boolean);

  return {
    id: product.id,
    name: product.name,
    brand: product.brand || '',
    description: product.description || '',
    tags,
    categoryId: product.categoryId,
    categoryName,
    categoryPath,
    status: product.status,
    price,
    maxPrice,
    stock,
    salesCount: product.salesCount || 0,
    image,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    suggest: { input: suggestInput },
  };
}

async function main() {
  console.log(`🔄 Syncing products from PG to ES (${ES_URL})...`);

  // 检查 ES 连接
  try {
    await es.cluster.health();
  } catch (err) {
    console.error('❌ Cannot connect to ES:', (err as Error).message);
    process.exit(1);
  }

  // 检查索引存在
  const exists = await es.indices.exists({ index: INDEX_NAME });
  if (!exists) {
    console.error(`❌ Index "${INDEX_NAME}" does not exist. Run create-es-index.ts first.`);
    process.exit(1);
  }

  // 获取所有商品
  const products = await prisma.product.findMany({
    include: {
      skus: true,
      images: true,
      category: true,
    },
  });

  console.log(`📦 Found ${products.length} products in PG`);

  if (products.length === 0) {
    console.log('⚠️  No products to sync');
    process.exit(0);
  }

  // 批量索引
  let indexed = 0;
  for (let i = 0; i < products.length; i += BATCH_SIZE) {
    const batch = products.slice(i, i + BATCH_SIZE);
    const operations = [];

    for (const product of batch) {
      const doc = await buildDoc(product);
      operations.push({ index: { _index: INDEX_NAME, _id: product.id } });
      operations.push(doc);
    }

    const result = await es.bulk({ operations, refresh: true });
    if (result.errors) {
      const errors = result.items.filter((item: any) => item.index?.error);
      console.error(`⚠️  ${errors.length} errors in batch:`, errors.slice(0, 3));
    }

    indexed += batch.length;
    console.log(`  ✅ ${indexed}/${products.length} synced`);
  }

  // 验证
  const count = await es.count({ index: INDEX_NAME });
  console.log(`\n✅ Sync complete! ES index "${INDEX_NAME}" now has ${count.count} documents.`);

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
