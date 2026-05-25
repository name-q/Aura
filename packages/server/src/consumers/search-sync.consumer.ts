import { BaseConsumer, type ConsumeMessage, TOPICS } from '../services/kafka.js';
import { indexDocument, deleteDocument } from '../services/elasticsearch.js';
import { logger } from '../utils/logger.js';

const PRODUCTS_INDEX = 'aura_products';

interface ProductEvent {
  action: 'INDEX' | 'DELETE';
  productId: string;
  data?: Record<string, unknown>;
}

export class SearchSyncConsumer extends BaseConsumer {
  constructor() {
    super('search-sync', [TOPICS.PRODUCT_EVENTS]);
  }

  async handle(message: ConsumeMessage): Promise<void> {
    const event = message.value as ProductEvent;
    if (!event || !event.action || !event.productId) {
      logger.warn('[SearchSync] Invalid message, skipping:', JSON.stringify(message.value));
      return;
    }

    switch (event.action) {
      case 'INDEX': {
        if (!event.data) {
          logger.warn(`[SearchSync] INDEX event missing data for product ${event.productId}`);
          return;
        }
        await indexDocument(PRODUCTS_INDEX, event.productId, event.data);
        logger.info(`[SearchSync] Indexed product ${event.productId}`);
        break;
      }
      case 'DELETE': {
        try {
          await deleteDocument(PRODUCTS_INDEX, event.productId);
          logger.info(`[SearchSync] Deleted product ${event.productId}`);
        } catch (err: any) {
          // 文档不存在时不算错误
          if (err?.meta?.statusCode === 404) {
            logger.debug(`[SearchSync] Product ${event.productId} not found in ES, skip delete`);
          } else {
            throw err;
          }
        }
        break;
      }
      default:
        logger.warn(`[SearchSync] Unknown action: ${(event as any).action}`);
    }
  }
}
