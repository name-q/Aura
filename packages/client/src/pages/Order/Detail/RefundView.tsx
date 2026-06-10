import React, { useEffect, useState } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Tag } from '../../../components/ui/Tag';
import { Button } from '../../../components/ui/Button';
import { getImageUrl } from '../../../utils/image';
import api from '../../../services/api';

interface RefundInfo {
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
  message: string;
  amount: number;
  applyTime: string;
  updatedAt?: string;
  attachments: number;
}

interface RefundViewProps {
  refunds: RefundInfo[];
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

const RefundView: React.FC<RefundViewProps> = ({ refunds, orderItems, onCancelRefund, cancelLoading }) => {
  const [contactPhone, setContactPhone] = useState<string>('');

  useEffect(() => {
    api.get('/client/config').then(r => r.data?.data).then((res: any) => {
      if (res?.contactPhone) setContactPhone(res.contactPhone);
    }).catch(() => {});
  }, []);

  const statusMap: Record<string, { label: string; variant: 'warning' | 'success' | 'error' }> = {
    pending: { label: '退款请求中', variant: 'warning' },
    approved: { label: '退款已通过', variant: 'success' },
    rejected: { label: '退款已拒绝', variant: 'error' },
  };

  const currentRefund = refunds[0]; // 最新的退款记录
  const historyRefunds = refunds.slice(1); // 历史记录

  const handleContactService = () => {
    if (contactPhone) {
      window.location.href = `tel:${contactPhone}`;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Current Refund */}
      <div className="bg-surface-container-lowest border border-error/20 rounded-lg p-6 relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-error" />
        <div className="flex gap-4 items-start">
          <div className="w-10 h-10 rounded-full bg-error-container flex items-center justify-center flex-shrink-0">
            <Icon name="RotateCcw" size={20} className="text-error" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="font-medium text-lg text-primary">退款申请</h3>
              <Tag variant={statusMap[currentRefund.status].variant}>
                {statusMap[currentRefund.status].label}
              </Tag>
            </div>
            <div className="space-y-2 text-sm text-on-surface-variant mb-4">
              <p>
                <span className="text-on-surface font-medium">退款原因: </span>
                {currentRefund.reason}
              </p>
              {currentRefund.status === 'rejected' && currentRefund.message && (
                <p>
                  <span className="text-on-surface font-medium">拒绝理由: </span>
                  <span className="text-error">"{currentRefund.message}"</span>
                </p>
              )}
              {currentRefund.status !== 'rejected' && currentRefund.message && (
                <p>
                  <span className="text-on-surface font-medium">客户留言: </span>
                  "{currentRefund.message}"
                </p>
              )}
              <p>
                <span className="text-on-surface font-medium">申请金额: </span>
                <span className="text-error font-medium">
                  ¥{currentRefund.amount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </p>
              <p>
                <span className="text-on-surface font-medium">申请时间: </span>
                {currentRefund.applyTime}
              </p>
            </div>
            {currentRefund.status === 'pending' && (
              <div className="flex items-center gap-3 pt-4 border-t border-surface-variant">
                <Button variant="outline" size="sm" onClick={handleContactService}>
                  {contactPhone ? `联系客服 ${contactPhone}` : '联系客服'}
                </Button>
                <button
                  className="text-sm text-on-surface-variant hover:text-primary transition-colors disabled:opacity-50"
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
        <h3 className="font-medium text-primary mb-4">退款商品</h3>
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
                      <Icon name="Image" size={24} className="text-on-surface-variant/30" />
                    </div>
                  )}
                </div>
                <div className="flex-grow">
                  <h4 className="text-sm font-medium text-primary">{item.name}</h4>
                  <p className="text-xs text-on-surface-variant mt-1">
                    {item.spec}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs text-on-surface-variant">
                      x{item.quantity}
                    </span>
                  </div>
                </div>
                <span className="text-sm text-primary font-medium">
                  ¥{(item.price * item.quantity).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Refund Progress Timeline */}
      <div className="bg-surface-container-lowest border border-surface-variant rounded-lg p-6">
        <h3 className="font-medium text-primary mb-4">退款进度</h3>
        <div className="relative pl-6 pt-2">
          <div className="absolute left-[11px] top-[14px] bottom-4 w-px bg-surface-variant" />
          {/* Current refund status */}
          <div className="relative flex gap-4 mb-5">
            <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-primary border-2 border-surface-container-lowest" />
            <div className="flex flex-col">
              <span className="text-sm font-medium text-primary">
                {currentRefund.status === 'pending' && '等待商家处理'}
                {currentRefund.status === 'approved' && '退款已通过'}
                {currentRefund.status === 'rejected' && '退款已被拒绝'}
              </span>
              <span className="text-xs text-on-surface-variant">
                {currentRefund.status === 'pending' && '预计 1-3 个工作日内处理'}
                {currentRefund.status === 'approved' && '退款金额将原路退回'}
                {currentRefund.status === 'rejected' && (currentRefund.message || '商家已拒绝退款申请')}
              </span>
              {currentRefund.updatedAt && currentRefund.status !== 'pending' && (
                <span className="text-xs text-on-surface-variant mt-0.5">{currentRefund.updatedAt}</span>
              )}
            </div>
          </div>
          <div className="relative flex gap-4 mb-5">
            <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-surface-variant border-2 border-surface-container-lowest" />
            <div className="flex flex-col">
              <span className="text-sm text-on-surface-variant">
                退款申请已提交
              </span>
              <span className="text-xs text-on-surface-variant">
                {currentRefund.applyTime}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* History Refunds */}
      {historyRefunds.length > 0 && (
        <div className="bg-surface-container-lowest border border-surface-variant rounded-lg p-6">
          <h3 className="font-medium text-primary mb-4">历史退款记录</h3>
          <div className="flex flex-col gap-3">
            {historyRefunds.map((refund, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-surface-container-low">
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                  refund.status === 'approved' ? 'bg-green-500' : refund.status === 'rejected' ? 'bg-error' : 'bg-warning'
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Tag variant={statusMap[refund.status].variant} className="text-xs">
                      {statusMap[refund.status].label}
                    </Tag>
                    <span className="text-xs text-on-surface-variant">{refund.applyTime}</span>
                  </div>
                  <p className="text-sm text-on-surface-variant mt-1">
                    原因: {refund.reason} · 金额: ¥{refund.amount.toFixed(2)}
                  </p>
                  {refund.message && refund.status === 'rejected' && (
                    <p className="text-xs text-error mt-0.5">拒绝理由: {refund.message}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default RefundView;
