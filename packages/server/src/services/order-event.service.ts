import { getProducer, TOPICS } from './kafka.js';
import { logger } from '../utils/logger.js';

/**
 * 订单事件类型
 */
export type OrderEventAction =
  | 'CREATED'           // 新订单创建
  | 'PAID'              // 已支付（余额扣款 or 凭证审核通过）
  | 'VOUCHER_UPLOADED'  // 上传了转账凭证
  | 'VOUCHER_REJECTED'  // 凭证被驳回
  | 'SHIPPED'           // 已发货
  | 'COMPLETED'         // 已完成（确认收货）
  | 'CANCELLED'         // 已取消
  | 'REFUND_REQUESTED'  // 申请退款
  | 'REFUND_APPROVED'   // 退款通过
  | 'REFUND_REJECTED'   // 退款拒绝
  | 'REFUND_CANCELLED'; // 退款撤销

export interface OrderEvent {
  action: OrderEventAction;
  orderId: string;
  orderNo: string;
  userId: string;
  enterpriseId: string;
  totalAmount?: string;
  extra?: Record<string, unknown>;
}

/**
 * 发送订单事件到 Kafka
 * try-catch 包裹，失败只记日志不阻塞业务
 */
export async function emitOrderEvent(event: OrderEvent): Promise<void> {
  try {
    await getProducer().send(TOPICS.ORDER_EVENTS, [
      {
        key: event.orderId,
        value: event,
      },
    ]);
    logger.info(`[OrderEvent] Emitted ${event.action} for order ${event.orderNo}`);
  } catch (err) {
    logger.error(`[OrderEvent] Failed to emit ${event.action} for order ${event.orderNo}: ${(err as Error).message}`);
  }
}
