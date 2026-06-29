import { BaseConsumer, type ConsumeMessage, TOPICS } from '../services/kafka.js';
import { transferProductImages } from '../services/imageTransfer.service.js';
import { logger } from '../utils/logger.js';

interface ProductEvent {
  action: string;
  productId: string;
  data?: Record<string, unknown>;
}

export class ImageTransferConsumer extends BaseConsumer {
  constructor() {
    super('image-transfer', [TOPICS.PRODUCT_EVENTS]);
  }

  async handle(message: ConsumeMessage): Promise<void> {
    const event = message.value as ProductEvent;
    if (!event || !event.productId) {
      return;
    }

    // 只处理 IMPORT_IMAGES 事件
    if (event.action !== 'IMPORT_IMAGES') {
      return;
    }

    logger.info(`[ImageTransferConsumer] Processing image transfer for product ${event.productId}`);
    await transferProductImages(event.productId);
  }
}
