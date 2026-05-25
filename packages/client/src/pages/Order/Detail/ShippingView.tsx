import React from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Tag } from '../../../components/ui/Tag';
import { getImageUrl } from '../../../utils/image';

interface ShippingInfo {
  company: string;
  trackingNo: string;
  status: 'pending' | 'shipped' | 'in_transit' | 'delivered';
  timeline: Array<{
    title: string;
    time: string;
    isCurrent?: boolean;
  }>;
}

interface ShippingViewProps {
  trackingUrl?: string | null;
  shipping: ShippingInfo;
  orderItems: Array<{
    name: string;
    spec: string;
    price: number;
    quantity: number;
    image?: string;
  }>;
  address: {
    receiver: string;
    phone: string;
    address: string;
  };
}

const ShippingView: React.FC<ShippingViewProps> = ({ shipping, orderItems, address, trackingUrl }) => {
  const statusMap: Record<string, { label: string; variant: 'default' | 'primary' | 'success' | 'warning' }> = {
    pending: { label: '待发货', variant: 'warning' },
    shipped: { label: '已发货', variant: 'primary' },
    in_transit: { label: '运输中', variant: 'primary' },
    delivered: { label: '已签收', variant: 'success' },
  };

  const handleCopyTrackingNo = () => {
    navigator.clipboard.writeText(shipping.trackingNo);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Logistics Tracking Widget */}
      <div className="bg-surface-container-lowest border border-surface-variant rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-h3 text-h3 text-primary">物流状态</h3>
          <Tag variant={statusMap[shipping.status].variant}>
            {statusMap[shipping.status].label}
          </Tag>
        </div>

        {/* Carrier Info */}
        <div className="flex items-center gap-4 p-4 bg-surface-container-low rounded-lg mb-5">
          <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center">
            <Icon name="package" size={20} className="text-on-surface-variant" />
          </div>
          <div className="flex-1">
            <p className="font-label-sm text-label-sm text-primary">{shipping.company}</p>
            <p className="font-caption text-caption text-on-surface-variant">
              单号: {shipping.trackingNo}
            </p>
          </div>
          <button
            onClick={handleCopyTrackingNo}
            className="font-caption text-caption text-primary hover:underline underline-offset-4 transition-colors"
          >
            复制
          </button>
          {trackingUrl && (
            <button
              onClick={() => window.open(trackingUrl, "_blank")}
              className="font-caption text-caption text-primary hover:underline underline-offset-4 transition-colors ml-3"
            >
              查询物流
            </button>
          )}
        </div>

        {/* Timeline */}
        <div className="relative pl-6 pt-2">
          <div className="absolute left-[11px] top-[14px] bottom-4 w-px bg-surface-variant" />
          {shipping.timeline.map((item, index) => (
            <div key={index} className="relative flex gap-4 mb-5 last:mb-0">
              <div
                className={`absolute -left-6 top-1 w-2.5 h-2.5 rounded-full border-2 border-surface-container-lowest ${
                  item.isCurrent ? 'bg-primary' : 'bg-surface-variant'
                }`}
              />
              <div className="flex flex-col">
                <span
                  className={`font-label-sm text-label-sm ${
                    item.isCurrent ? 'text-primary' : 'text-on-surface-variant'
                  }`}
                >
                  {item.title}
                </span>
                <span className="font-caption text-caption text-on-surface-variant">
                  {item.time}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Shipping Address */}
      <div className="bg-surface-container-lowest border border-surface-variant rounded-lg p-6">
        <h3 className="font-h3 text-h3 text-primary mb-4">收货地址</h3>
        <div className="flex items-start gap-3">
          <Icon name="location_on" size={20} className="text-on-surface-variant mt-0.5" />
          <div>
            <p className="font-label-sm text-label-sm text-primary mb-1">
              {address.receiver}{' '}
              <span className="text-on-surface-variant ml-2">{address.phone}</span>
            </p>
            <p className="font-body-md text-body-md text-on-surface-variant">{address.address}</p>
          </div>
        </div>
      </div>

      {/* Order Items */}
      <div className="bg-surface-container-lowest border border-surface-variant rounded-lg p-6">
        <h3 className="font-h3 text-h3 text-primary mb-4">包裹商品</h3>
        <div className="flex flex-col gap-4">
          {orderItems.map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-4 py-3 border-b border-surface-variant last:border-b-0"
            >
              <div className="w-16 h-16 bg-surface-container-low rounded flex-shrink-0 overflow-hidden">
                {item.image ? (
                  <img src={getImageUrl(item.image, { width: 400 })} alt={item.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Icon name="image" size={20} className="text-on-surface-variant/30" />
                  </div>
                )}
              </div>
              <div className="flex-grow">
                <h4 className="font-label-sm text-label-sm text-primary">{item.name}</h4>
                <p className="font-caption text-caption text-on-surface-variant mt-0.5">
                  {item.spec}
                </p>
                <p className="font-caption text-caption text-on-surface-variant">
                  x{item.quantity}
                </p>
              </div>
              <span className="font-body-md text-body-md text-primary font-medium">
                ¥{(item.price * item.quantity).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          ))}
        </div>
        {/* Order Summary */}
        <div className="flex justify-end pt-4 mt-4 border-t border-surface-variant">
          <div className="w-64 flex flex-col gap-2">
            <div className="flex justify-between font-caption text-caption text-on-surface-variant">
              <span>商品总额</span>
              <span>
                ¥
                {orderItems
                  .reduce((sum, item) => sum + item.price * item.quantity, 0)
                  .toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between font-caption text-caption text-on-surface-variant">
              <span>运费</span>
              <span>¥0.00</span>
            </div>
            <div className="h-px bg-surface-variant my-1" />
            <div className="flex justify-between font-label-sm text-label-sm text-primary">
              <span>实付款</span>
              <span className="font-h3 text-h3">
                ¥
                {orderItems
                  .reduce((sum, item) => sum + item.price * item.quantity, 0)
                  .toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShippingView;
