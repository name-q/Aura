/**
 * 创建 aura_products ES 索引
 * 用法: cd packages/server && npx tsx scripts/create-es-index.ts [--force]
 */
import { Client } from '@elastic/elasticsearch';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const INDEX_NAME = 'aura_products';
const ES_URL = process.env.ES_URL || 'http://localhost:9200';
const force = process.argv.includes('--force');

const client = new Client({ node: ES_URL });

async function main() {
  console.log(`🔍 Connecting to ES: ${ES_URL}`);

  // 检查连接
  try {
    const health = await client.cluster.health();
    console.log(`✅ ES cluster status: ${health.status}`);
  } catch (err) {
    console.error('❌ Cannot connect to Elasticsearch:', (err as Error).message);
    process.exit(1);
  }

  // 验证 IK 插件已安装
  try {
    await client.indices.analyze({
      analyzer: 'ik_smart',
      text: '测试分词',
    });
    console.log('✅ IK analyzer plugin verified');
  } catch (err) {
    console.error('❌ IK analyzer plugin not available. Ensure ES is built with IK plugin.');
    process.exit(1);
  }

  // 检查索引是否存在
  const exists = await client.indices.exists({ index: INDEX_NAME });
  if (exists) {
    if (force) {
      console.log(`⚠️  --force: Deleting existing index "${INDEX_NAME}"...`);
      await client.indices.delete({ index: INDEX_NAME });
    } else {
      console.log(`⚠️  Index "${INDEX_NAME}" already exists. Use --force to recreate.`);
      process.exit(0);
    }
  }

  // 创建索引 — 使用 ik_max_word 索引，ik_smart 搜索
  await client.indices.create({
    index: INDEX_NAME,
    settings: {
      number_of_shards: 1,
      number_of_replicas: 0,
    },
    mappings: {
      properties: {
        id: { type: 'keyword' },
        name: {
          type: 'text',
          analyzer: 'ik_max_word',
          search_analyzer: 'ik_smart',
          fields: {
            keyword: { type: 'keyword', ignore_above: 256 },
          },
        },
        brand: {
          type: 'text',
          analyzer: 'ik_max_word',
          search_analyzer: 'ik_smart',
          fields: {
            keyword: { type: 'keyword', ignore_above: 128 },
          },
        },
        description: {
          type: 'text',
          analyzer: 'ik_max_word',
          search_analyzer: 'ik_smart',
        },
        tags: { type: 'keyword' },
        categoryId: { type: 'keyword' },
        categoryName: {
          type: 'keyword',
          fields: {
            text: { type: 'text', analyzer: 'ik_max_word', search_analyzer: 'ik_smart' },
          },
        },
        categoryPath: { type: 'keyword' },
        status: { type: 'keyword' },
        price: { type: 'float' },
        maxPrice: { type: 'float' },
        stock: { type: 'integer' },
        salesCount: { type: 'integer' },
        image: { type: 'keyword' },
        createdAt: { type: 'date' },
        updatedAt: { type: 'date' },
        suggest: {
          type: 'completion',
          analyzer: 'simple',
          preserve_separators: true,
          preserve_position_increments: true,
          max_input_length: 50,
        },
      },
    },
  });

  console.log(`✅ Index "${INDEX_NAME}" created successfully with IK analyzer!`);

  // 验证分词效果
  const analyzeResult = await client.indices.analyze({
    index: INDEX_NAME,
    analyzer: 'ik_smart',
    text: '联想笔记本电脑',
  });
  console.log(`📝 IK分词验证 "联想笔记本电脑":`);
  console.log(`   → ${(analyzeResult.tokens || []).map((t: any) => t.token).join(' | ')}`);
}

main().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
