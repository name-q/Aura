import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middlewares/errorHandler.js';
import apiRouter from './routes/index.js';
import { checkESHealth, ensureIndex } from './services/elasticsearch.js';
import { initKafka, shutdownKafka, checkKafkaHealth, registerConsumer } from './services/kafka.js';
import { SearchSyncConsumer } from './consumers/search-sync.consumer.js';
import { autoSeed } from './services/seed.js';
import { NotificationConsumer } from './consumers/notification.consumer.js';
import { ImageTransferConsumer } from './consumers/image-transfer.consumer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Trust proxy for correct req.ip behind reverse proxy
app.set('trust proxy', 1);

// Middlewares
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: config.cors.origins, credentials: true }));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Static files (uploads)
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// API routes
app.use('/api', apiRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Production: serve static frontend files
if (config.nodeEnv === 'production') {
  const publicDir = path.resolve(__dirname, '../public');
  const adminDir = path.join(publicDir, 'admin');
  const clientDir = path.join(publicDir, 'client');

  // Admin SPA: /admin/*
  if (fs.existsSync(adminDir)) {
    app.use('/admin', express.static(adminDir));
    app.get('/admin/{*splat}', (_req, res) => {
      res.sendFile(path.join(adminDir, 'index.html'));
    });
  }

  // Client SPA: /* (fallback for non-api, non-uploads, non-admin)
  if (fs.existsSync(clientDir)) {
    app.use(express.static(clientDir));
    app.get('{*splat}', (req, res, next) => {
      // Skip API, uploads, admin, health paths
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/admin') || req.path === '/health') {
        return next();
      }
      res.sendFile(path.join(clientDir, 'index.html'));
    });
  }
}

// Error handler
app.use(errorHandler);

// Start server
app.listen(config.port, () => {
  logger.info(`🚀 Aura Server running on port ${config.port} (${config.nodeEnv})`);

  // 异步连接 ES + Kafka（不阻塞启动）
  initInfrastructure();
});

async function initInfrastructure() {
  // Auto-seed essential data (regions, etc.)
  await autoSeed();
  // Elasticsearch
  try {
    const esHealthy = await checkESHealth();
    if (esHealthy) {
      logger.info('✅ Elasticsearch connected');
      await ensureIndex();
    } else {
      logger.warn('⚠️  Elasticsearch not healthy, some features may be unavailable');
    }
  } catch (err) {
    logger.warn(`⚠️  Elasticsearch connection failed: ${(err as Error).message}`);
  }

  // Kafka Producer + Consumers
  try {
    await initKafka();
    const kafkaHealthy = await checkKafkaHealth();
    if (kafkaHealthy) {
      logger.info('✅ Kafka connected');

      // 启动 SearchSyncConsumer
      const searchSyncConsumer = new SearchSyncConsumer();
      registerConsumer(searchSyncConsumer);
      await searchSyncConsumer.start();
      logger.info('✅ SearchSyncConsumer started');

      // 启动 NotificationConsumer
      const notificationConsumer = new NotificationConsumer();
      registerConsumer(notificationConsumer);
      await notificationConsumer.start();
      logger.info('✅ NotificationConsumer started');

      // 启动 ImageTransferConsumer
      const imageTransferConsumer = new ImageTransferConsumer();
      registerConsumer(imageTransferConsumer);
      await imageTransferConsumer.start();
      logger.info('✅ ImageTransferConsumer started');
    } else {
      logger.warn('⚠️  Kafka not healthy, consumers will not start');
    }
  } catch (err) {
    logger.warn(`⚠️  Kafka connection failed: ${(err as Error).message}`);
  }
}

// 优雅关闭
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down...');
  await shutdownKafka();
  process.exit(0);
});

export default app;
