import { Kafka, type Producer, type Consumer, type EachMessagePayload, logLevel } from 'kafkajs';
import { randomUUID } from 'crypto';
import { createClient, type RedisClientType } from 'redis';
import { logger } from '../utils/logger.js';

// ============ Topic 常量 ============
export const TOPICS = {
  ORDER_EVENTS: 'aura.order.events',
  PRODUCT_EVENTS: 'aura.product.events',
  NOTIFICATION: 'aura.notification',
  DLQ: 'aura.dlq',
} as const;

// ============ Kafka 实例 ============
let kafka: Kafka | null = null;

function getKafka(): Kafka {
  if (!kafka) {
    const brokers = (process.env.KAFKA_BROKERS || 'localhost:9092').split(',');
    kafka = new Kafka({
      clientId: 'aura-server',
      brokers,
      logLevel: logLevel.WARN,
    });
  }
  return kafka;
}

// ============ Producer ============
export class KafkaProducer {
  private producer: Producer;
  private connected = false;

  constructor() {
    this.producer = getKafka().producer({
      idempotent: true,
    });
  }

  async connect(): Promise<void> {
    if (this.connected) return;
    await this.producer.connect();
    this.connected = true;
    logger.info('[Kafka] Producer connected (idempotent)');
  }

  async send(
    topic: string,
    messages: Array<{ key?: string; value: unknown; headers?: Record<string, string> }>
  ): Promise<void> {
    if (!this.connected) await this.connect();
    await this.producer.send({
      topic,
      acks: -1,
      messages: messages.map((msg) => {
        const eventId = randomUUID();
        const timestamp = Date.now().toString();
        return {
          key: msg.key || undefined,
          value: JSON.stringify(msg.value),
          headers: {
            eventId,
            timestamp,
            ...msg.headers,
          },
        };
      }),
    });
  }

  async disconnect(): Promise<void> {
    if (!this.connected) return;
    await this.producer.disconnect();
    this.connected = false;
    logger.info('[Kafka] Producer disconnected');
  }
}

// ============ Consumer 基类 ============
export interface ConsumeMessage {
  topic: string;
  partition: number;
  offset: string;
  key: string | null;
  value: unknown;
  headers: Record<string, string | undefined>;
  eventId: string | null;
}

export abstract class BaseConsumer {
  private consumer: Consumer;
  private connected = false;
  private redis: RedisClientType | null = null;
  private groupId: string;
  private topics: string[];
  private maxRetries = 3;
  // 退避基数：1s, 2s, 4s
  private retryDelays = [1000, 2000, 4000];

  constructor(groupId: string, topics: string[]) {
    this.groupId = groupId;
    this.topics = topics;
    this.consumer = getKafka().consumer({ groupId });
  }

  /**
   * 子类实现消息处理逻辑
   */
  abstract handle(message: ConsumeMessage): Promise<void>;

  async connect(): Promise<void> {
    if (this.connected) return;

    // Redis 用于幂等去重
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6380';
    this.redis = createClient({ url: redisUrl }) as RedisClientType;
    await this.redis.connect();

    await this.consumer.connect();
    for (const topic of this.topics) {
      await this.consumer.subscribe({ topic, fromBeginning: false });
    }
    this.connected = true;
    logger.info(`[Kafka] Consumer "${this.groupId}" connected, topics: ${this.topics.join(', ')}`);
  }

  async start(): Promise<void> {
    if (!this.connected) await this.connect();

    await this.consumer.run({
      autoCommit: false,
      eachMessage: async (payload: EachMessagePayload) => {
        const { topic, partition, message } = payload;
        const key = message.key?.toString() || null;
        const value = message.value ? JSON.parse(message.value.toString()) : null;
        const headers: Record<string, string | undefined> = {};
        if (message.headers) {
          for (const [k, v] of Object.entries(message.headers)) {
            headers[k] = v?.toString();
          }
        }
        const eventId = headers['eventId'] || (value as any)?.eventId || null;

        const msg: ConsumeMessage = {
          topic,
          partition,
          offset: message.offset,
          key,
          value,
          headers,
          eventId,
        };

        // 幂等检查（Redis SETNX，5分钟窗口）
        if (eventId && this.redis) {
          const dedupKey = `kafka:dedup:${this.groupId}:${eventId}`;
          const wasSet = await this.redis.set(dedupKey, '1', { NX: true, EX: 300 });
          if (!wasSet) {
            logger.debug(`[Kafka] Duplicate message skipped: ${eventId}`);
            await this.consumer.commitOffsets([
              { topic, partition, offset: (BigInt(message.offset) + 1n).toString() },
            ]);
            return;
          }
        }

        // 重试机制（指数退避 1s/2s/4s）
        let lastError: Error | null = null;
        for (let attempt = 0; attempt < this.maxRetries; attempt++) {
          try {
            await this.handle(msg);
            lastError = null;
            break;
          } catch (err) {
            lastError = err as Error;
            logger.warn(
              `[Kafka] Consumer "${this.groupId}" handle error (attempt ${attempt + 1}/${this.maxRetries}): ${lastError.message}`
            );
            if (attempt < this.maxRetries - 1) {
              await this.sleep(this.retryDelays[attempt]);
            }
          }
        }

        // 全部重试失败 → 写入死信队列
        if (lastError) {
          logger.error(`[Kafka] Message sent to DLQ after ${this.maxRetries} retries: ${lastError.message}`);
          await this.sendToDLQ(msg, lastError);
        }

        // 手动 commit
        await this.consumer.commitOffsets([
          { topic, partition, offset: (BigInt(message.offset) + 1n).toString() },
        ]);
      },
    });
  }

  private async sendToDLQ(msg: ConsumeMessage, error: Error): Promise<void> {
    try {
      const dlqProducer = getKafka().producer();
      await dlqProducer.connect();
      await dlqProducer.send({
        topic: TOPICS.DLQ,
        messages: [
          {
            key: msg.key || undefined,
            value: JSON.stringify({
              originalTopic: msg.topic,
              originalPartition: msg.partition,
              originalOffset: msg.offset,
              message: msg.value,
              error: error.message,
              groupId: this.groupId,
              failedAt: new Date().toISOString(),
            }),
          },
        ],
      });
      await dlqProducer.disconnect();
    } catch (dlqErr) {
      logger.error(`[Kafka] Failed to send to DLQ: ${(dlqErr as Error).message}`);
    }
  }

  async disconnect(): Promise<void> {
    if (!this.connected) return;
    await this.consumer.disconnect();
    if (this.redis) {
      await this.redis.disconnect();
      this.redis = null;
    }
    this.connected = false;
    logger.info(`[Kafka] Consumer "${this.groupId}" disconnected`);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// 保留旧名称兼容
export { BaseConsumer as KafkaConsumer };

// ============ 健康检查 ============
export async function checkKafkaHealth(): Promise<boolean> {
  try {
    const admin = getKafka().admin();
    await admin.connect();
    await admin.listTopics();
    await admin.disconnect();
    return true;
  } catch {
    return false;
  }
}

// ============ 全局 Producer 单例 ============
let globalProducer: KafkaProducer | null = null;

export function getProducer(): KafkaProducer {
  if (!globalProducer) {
    globalProducer = new KafkaProducer();
  }
  return globalProducer;
}

// ============ Consumer 注册 ============
const consumers: BaseConsumer[] = [];

export function registerConsumer(consumer: BaseConsumer): void {
  consumers.push(consumer);
}

// ============ 初始化 & 优雅关闭 ============

/**
 * 初始化 Kafka：连接 Producer
 */
export async function initKafka(): Promise<void> {
  await getProducer().connect();
}

/**
 * 优雅关闭 Kafka：断开 Producer + 所有 Consumer
 */
export async function shutdownKafka(): Promise<void> {
  logger.info('[Kafka] Graceful shutdown initiated...');
  if (globalProducer) {
    await globalProducer.disconnect();
    globalProducer = null;
  }
  for (const consumer of consumers) {
    await consumer.disconnect();
  }
  consumers.length = 0;
}

// 进程信号处理
process.on('SIGTERM', shutdownKafka);
process.on('SIGINT', shutdownKafka);
