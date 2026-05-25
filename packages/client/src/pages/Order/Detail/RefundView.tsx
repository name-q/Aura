import React from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Tag } from '../../../components/ui/Tag';
import { Button } from '../../../components/ui/Button';
import { getImageUrl } from '../../../utils/image';

interface RefundInfo {
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
  message: string;
  amount: number;
  applyTime: string;
  attachments: number;
}

interface RefundViewProps {
  refund: RefundInfo;
  orderItems: Array<{
    name: string;
    spec: string;
    price: number;
    quantity: number;
    image?: string;
    isRefundTarget?: boolean;
  }>;
  onCancelRefund?: () => void;
  cancelLoading?: boolean;
}

const RefundView: React.FC<RefundViewProps> = ({ refund, orderItems, onCancelRefund, cancelLoading }) => {
  const statusMap: Record<string, { label: string; variant: 'warning' | 'success' | 'error' }> = {
    pending: { label: '退款请求中', variant: 'warning' },
    approved: { label: '退款已通过', variant: 'success' },
    rejected: { label: '退款已拒绝', variant: 'error' },
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Refund Alert Banner */}
      <div className="bg-surface-container-lowest border border-error/20 rounded-lg p-6 relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-error" />
        <div className="flex gap-4 items-start">
          <div className="w-10 h-10 rounded-full bg-error-container flex items-center justify-center flex-shrink-0">
            <Icon name="assignment_return" size={20} className="text-error" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="font-label-sm text-label-sm text-primary text-lg">退款申请</h3>
              <Tag variant={statusMap[refund.status].variant}>
                {statusMap[refund.status].label}
              </Tag>
            </div>
            <div className="space-y-2 font-caption text-caption text-on-surface-variant mb-4">
              <p>
                <span className="text-on-surface font-medium">退款原因: </span>
                {refund.reason}
              </p>
              {refund.status === 'rejected' && refund.message && (
                <p>
                  <span className="text-on-surface font-medium">客服留言: </span>
                  "{refund.message}"
                </p>
              )}
              {refund.status !== 'rejected' && refund.message && (
                <p>
                  <span className="text-on-surface font-medium">客户留言: </span>
                  "{refund.message}"
                </p>
              )}
              <p>
                <span className="text-on-surface font-medium">申请金额: </span>
                <span className="text-error font-medium">
                  ¥{refund.amount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </p>
              <p>
                <span className="text-on-surface font-medium">申请时间: </span>
                {refund.applyTime}
              </p>
            </div>
            {refund.attachments > 0 && (
              <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-surface-container text-on-surface font-caption text-caption hover:bg-surface-container-high border border-surface-variant transition-colors mb-4">
                <Icon name="image" size={14} />
                查看附件凭证 ({refund.attachments})
              </button>
            )}
            {refund.status === 'pending' && (
              <div className="flex items-center gap-3 pt-4 border-t border-surface-variant">
                <Button variant="outline" size="sm">
                  联系客服
                </Button>
                <button
                  className="font-caption text-caption text-on-surface-variant hover:text-primary transition-colors disabled:opacity-50"
                  onClick={onCancelRefund}
                  disabled={cancelLoading}
                >
                  {cancelLoading ? '撤销中...' : '撤销申请'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Refund Target Products */}
      <div className="bg-surface-container-lowest border border-surface-variant rounded-lg p-6">
        <h3 className="font-h3 text-h3 text-primary mb-4">退款商品</h3>
        <div className="flex flex-col gap-4">
          {orderItems
            .filter((item) => item.isRefundTarget)
            .map((item, i) => (
              <div
                key={i}
                className="flex items-center gap-4 py-3 border-b border-surface-variant last:border-b-0"
              >
                <div className="w-20 h-24 bg-surface-container-low rounded flex-shrink-0 overflow-hidden relative">
                  {item.image ? (
                    <img
                      src={getImageUrl(item.image, { width: 400 })}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Icon name="image" size={24} className="text-on-surface-variant/30" />
                    </div>
                  )}
                </div>
                <div className="flex-grow">
                  <h4 className="font-label-sm text-label-sm text-primary">{item.name}</h4>
                  <p className="font-caption text-caption text-on-surface-variant mt-1">
                    {item.spec}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="font-caption text-caption text-on-surface-variant">
                      x{item.quantity}
                    </span>
                    <span className="text-error font-caption text-caption flex items-center gap-1">
                      <Icon name="warning" size={12} />
                      退款目标商品
                    </span>
                  </div>
                </div>
                <span className="font-body-md text-body-md text-primary font-medium">
                  ¥{(item.price * item.quantity).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Refund Progress */}
      <div className="bg-surface-container-lowest border border-surface-variant rounded-lg p-6">
        <h3 className="font-h3 text-h3 text-primary mb-4">退款进度</h3>
        <div className="relative pl-6 pt-2">
          <div className="absolute left-[11px] top-[14px] bottom-4 w-px bg-surface-variant" />
          <div className="relative flex gap-4 mb-5">
            <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-primary border-2 border-surface-container-lowest" />
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-primary">
                {refund.status === 'pending' && '等待商家处理'}
                {refund.status === 'approved' && '退款已通过'}
                {refund.status === 'rejected' && '退款已被拒绝'}
              </span>
              <span className="font-caption text-caption text-on-surface-variant">
                {refund.status === 'pending' && '预计 1-3 个工作日内处理'}
                {refund.status === 'approved' && '退款金额将原路退回'}
                {refund.status === 'rejected' && (refund.message || '商家已拒绝退款申请')}
              </span>
            </div>
          </div>
          <div className="relative flex gap-4 mb-5">
            <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-surface-variant border-2 border-surface-container-lowest" />
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                退款申请已提交
              </span>
              <span className="font-caption text-caption text-on-surface-variant">
                {refund.applyTime}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RefundView;
