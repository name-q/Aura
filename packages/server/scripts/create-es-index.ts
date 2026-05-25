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

async function checkIKPlugin(): Promise<boolean> {
  try {
    const plugins = await client.cat.plugins({ format: 'json' });
    const hasIK = (plugins as any[]).some((p: any) => p.component === 'analysis-ik');
    return hasIK;
  } catch {
    return false;
  }
}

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

  // 检查 IK 分词器
  const hasIK = await checkIKPlugin();
  const analyzer = hasIK ? 'ik_max_word' : 'standard';
  const searchAnalyzer = hasIK ? 'ik_smart' : 'standard';
  console.log(`📝 Analyzer: ${analyzer} (IK plugin ${hasIK ? 'detected' : 'not found, fallback to standard'})`);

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

  // 创建索引
  await client.indices.create({
    index: INDEX_NAME,
    settings: {
      number_of_shards: 1,
      number_of_replicas: 0,
      analysis: hasIK
        ? {
            analyzer: {
              ik_max: { type: 'custom', tokenizer: 'ik_max_word' },
              ik_smart_analyzer: { type: 'custom', tokenizer: 'ik_smart' },
            },
          }
        : undefined,
    },
    mappings: {
      properties: {
        id: { type: 'keyword' },
        name: {
          type: 'text',
          analyzer,
          search_analyzer: searchAnalyzer,
          fields: {
            keyword: { type: 'keyword', ignore_above: 256 },
          },
        },
        brand: {
          type: 'text',
          analyzer,
          search_analyzer: searchAnalyzer,
          fields: {
            keyword: { type: 'keyword', ignore_above: 128 },
          },
        },
        description: {
          type: 'text',
          analyzer,
          search_analyzer: searchAnalyzer,
        },
        tags: { type: 'keyword' },
        categoryId: { type: 'keyword' },
        categoryName: {
          type: 'keyword',
          fields: {
            text: { type: 'text', analyzer, search_analyzer: searchAnalyzer },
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

  console.log(`✅ Index "${INDEX_NAME}" created successfully!`);

  // 验证
  const mapping = await client.indices.getMapping({ index: INDEX_NAME });
  console.log(`📋 Mapping fields: ${Object.keys((mapping as any)[INDEX_NAME].mappings.properties).join(', ')}`);
}

main().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
