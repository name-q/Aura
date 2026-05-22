import { createClient } from 'redis';
import { config } from '../config/index.js';
import { logger } from './logger.js';

const redisClient = createClient({ url: config.redis.url });

redisClient.on('error', (err) => {
  logger.error('Redis Client Error:', err);
});

redisClient.on('connect', () => {
  logger.info('Redis connected');
});

// 连接 Redis
let connected = false;
export async function ensureRedisConnected() {
  if (!connected) {
    await redisClient.connect();
    connected = true;
  }
  return redisClient;
}

// 启动时自动连接
ensureRedisConnected().catch((err) => {
  logger.error('Redis initial connection failed:', err);
});

export { redisClient };
