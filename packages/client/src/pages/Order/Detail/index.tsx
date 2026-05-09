import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';

const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  // Mock order data
  const order = {
    id: id || 'ORD-20240115-001',
    status: '已发货',
    createTime: '2024-01-15 14:30:00',
    items: [
      { name: 'MacBook Pro 14英寸', price: 16999, quantity: 1, image: '' },
      { name: 'Aura Studio 无线降噪耳机', price: 2499, quantity: 2, image: '' },
    ],
    address: '上海市浦东新区张江高科技园区博云路2号',
    receiver: '陈伟',
    phone: '138 0000 0000',
    totalPrice: 21997,
    shipping: { company: '顺丰速运', trackingNo: 'SF1234567890' },
  };

  return (
    <main className="max-w-[1280px] mx-auto px-6 py-stack-lg">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 mb-stack-md font-caption text-caption text-on-surface-variant">
        <Link to="/account/orders" className="hover:text-primary transition-colors">我的订单</Link>
        <Icon name="chevron_right" size={14} />
        <span className="text-primary">订单详情</span>
      </nav>

      <div className="flex flex-col gap-stack-md">
        {/* Order Status */}
        <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
              <Icon name="local_shipping" size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="font-h3 text-h3 text-primary">{order.status}</h1>
              <p className="font-caption text-caption text-on-surface-variant">
                订单号: {order.id}
              </p>
            </div>
          </div>
          {order.shipping && (
            <div className="bg-surface p-4 rounded mt-4">
              <p className="font-label-sm text-label-sm text-primary mb-1">
                {order.shipping.company}
              </p>
              <p className="font-caption text-caption text-on-surface-variant">
                运单号: {order.shipping.trackingNo}
              </p>
            </div>
          )}
        </section>

        {/* Shipping Address */}
        <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
          <h3 className="font-h3 text-h3 text-primary mb-4">收货信息</h3>
          <div className="flex items-start gap-3">
            <Icon name="location_on" size={20} className="text-on-surface-variant mt-0.5" />
            <div>
              <p className="font-label-sm text-label-sm text-primary mb-1">
                {order.receiver} <span className="text-on-surface-variant ml-2">{order.phone}</span>
              </p>
              <p className="font-body-md text-body-md text-on-surface-variant">{order.address}</p>
            </div>
          </div>
        </section>

        {/* Order Items */}
        <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
          <h3 className="font-h3 text-h3 text-primary mb-4">商品清单</h3>
          <div className="flex flex-col gap-4">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center gap-4 py-3 border-b border-surface-variant last:border-b-0">
                <div className="w-16 h-16 bg-surface-container-low rounded flex-shrink-0" />
                <div className="flex-grow">
                  <h4 className="font-label-sm text-label-sm text-primary">{item.name}</h4>
                  <p className="font-caption text-caption text-on-surface-variant">x{item.quantity}</p>
                </div>
                <span className="font-body-md text-body-md text-primary font-medium">
                  ¥ {(item.price * item.quantity).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
          <div className="flex justify-end pt-4 mt-4 border-t border-surface-variant">
            <span className="font-h3 text-h3 text-primary">
              合计: ¥ {order.totalPrice.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </section>
      </div>
    </main>
  );
};

export default OrderDetailPage;
