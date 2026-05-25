/**
 * 创建 Kafka Topics
 * 用法: cd packages/server && npx tsx scripts/setup-kafka-topics.ts
 */
import { Kafka } from 'kafkajs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const BROKERS = (process.env.KAFKA_BROKERS || 'localhost:9092').split(',');

const TOPICS = [
  { topic: 'aura.order.events', numPartitions: 3, replicationFactor: 1 },
  { topic: 'aura.product.events', numPartitions: 3, replicationFactor: 1 },
  { topic: 'aura.notification', numPartitions: 2, replicationFactor: 1 },
  { topic: 'aura.dlq', numPartitions: 1, replicationFactor: 1 },
];

async function main() {
  console.log(`🔗 Connecting to Kafka: ${BROKERS.join(', ')}`);

  const kafka = new Kafka({
    clientId: 'aura-setup',
    brokers: BROKERS,
  });

  const admin = kafka.admin();
  await admin.connect();
  console.log('✅ Connected to Kafka');

  // 获取已有 topics
  const existingTopics = await admin.listTopics();
  console.log(`📋 Existing topics: ${existingTopics.length > 0 ? existingTopics.join(', ') : '(none)'}`);

  // 过滤出需要创建的
  const toCreate = TOPICS.filter((t) => !existingTopics.includes(t.topic));

  if (toCreate.length === 0) {
    console.log('✅ All topics already exist, nothing to do.');
  } else {
    await admin.createTopics({
      topics: toCreate,
      waitForLeaders: true,
    });
    console.log(`✅ Created topics: ${toCreate.map((t) => t.topic).join(', ')}`);
  }

  // 列出最终状态
  const finalTopics = await admin.listTopics();
  console.log(`\n📋 Final topic list:`);
  for (const t of finalTopics.filter((t) => t.startsWith('aura.'))) {
    console.log(`   - ${t}`);
  }

  await admin.disconnect();
}

main().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
