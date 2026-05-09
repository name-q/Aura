import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';
import { Tabs } from '../../../components/ui/Tabs';
import RefundView from './RefundView';
import ShippingView from './ShippingView';

const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState('overview');

  // Mock order data
  const order = {
    id: id || 'ORD-20240115-001',
    status: '已发货',
    createTime: '2024-01-15 14:30:00',
    items: [
      { name: 'MacBook Pro 14英寸', spec: 'M3 Max / 32GB / 1TB / 银色', price: 16999, quantity: 1, image: '' },
      { name: 'Aura Studio 无线降噪耳机', spec: '黑色 / 蓝牙 5.0', price: 2499, quantity: 2, image: '' },
    ],
    address: {
      receiver: '陈伟',
      phone: '138 0000 0000',
      address: '上海市浦东新区张江高科技园区博云路2号',
    },
    totalPrice: 21997,
    shipping: {
      company: '顺丰速运 (SF Express)',
      trackingNo: 'SF1234567890123',
      status: 'in_transit' as const,
      timeline: [
        { title: '快件已到达上海浦东转运中心', time: '2024-01-17 08:30:00', isCurrent: true },
        { title: '快件已从北京发出', time: '2024-01-16 20:15:00' },
        { title: '快递员已揽件', time: '2024-01-16 14:30:00' },
        { title: '商家已发货', time: '2024-01-16 10:15:00' },
        { title: '订单创建', time: '2024-01-15 14:30:00' },
      ],
    },
    refund: {
      status: 'pending' as const,
      reason: '商品与描述不符 / 质量问题',
      message: '收到的耳机左耳有杂音，降噪功能异常，与页面描述的效果不符。希望尽快处理退款。',
      amount: 2499.0,
      applyTime: '2024-01-18 09:20:00',
      attachments: 3,
    },
  };

  const tabItems = [
    { key: 'overview', label: '订单概览' },
    { key: 'shipping', label: '物流信息' },
    { key: 'refund', label: '退款详情' },
  ];

  return (
    <main className="max-w-[1280px] mx-auto px-6 py-stack-lg">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 mb-stack-md font-caption text-caption text-on-surface-variant">
        <Link to="/account/orders" className="hover:text-primary transition-colors">
          我的订单
        </Link>
        <Icon name="chevron_right" size={14} />
        <span className="text-primary">订单详情</span>
      </nav>

      {/* Order Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
            <Icon name="local_shipping" size={24} className="text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-h3 text-h3 text-primary">{order.status}</h1>
              {order.refund && (
                <span className="px-2 py-0.5 rounded bg-error-container text-on-error-container font-caption text-caption">
                  退款请求中
                </span>
              )}
            </div>
            <p className="font-caption text-caption text-on-surface-variant">
              订单号: {order.id}
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="px-4 py-2 border border-outline-variant rounded-lg font-label-sm text-label-sm text-on-surface hover:bg-surface-container-low transition-colors">
            导出 PDF
          </button>
          <button className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-sm text-label-sm hover:opacity-90 transition-colors">
            再次购买
          </button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs items={tabItems} activeKey={activeTab} onChange={setActiveTab} className="mb-6" />

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="flex flex-col gap-stack-md">
          {/* Order Status */}
          <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-2">
                <span className="font-caption text-caption text-on-surface-variant uppercase tracking-wider">
                  订单状态
                </span>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="font-h3 text-h3">{order.status}</span>
                </div>
              </div>
              <div className="space-y-2 border-l border-surface-variant md:pl-8">
                <span className="font-caption text-caption text-on-surface-variant uppercase tracking-wider">
                  下单时间
                </span>
                <p className="font-body-md text-body-md">{order.createTime}</p>
              </div>
              <div className="space-y-2 border-l border-surface-variant md:pl-8">
                <span className="font-caption text-caption text-on-surface-variant uppercase tracking-wider">
                  支付方式
                </span>
                <div className="flex items-center gap-2">
                  <Icon name="account_balance_wallet" size={18} className="text-on-surface-variant" />
                  <p className="font-body-md text-body-md">余额支付</p>
                </div>
              </div>
            </div>
          </section>

          {/* Shipping Info Summary */}
          {order.shipping && (
            <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Icon name="local_shipping" size={20} className="text-primary" />
                  <div>
                    <p className="font-label-sm text-label-sm text-primary">
                      {order.shipping.company}
                    </p>
                    <p className="font-caption text-caption text-on-surface-variant">
                      运单号: {order.shipping.trackingNo}
                    </p>
                  </div>
                </div>
                <button
                  className="font-caption text-caption text-primary hover:underline"
                  onClick={() => setActiveTab('shipping')}
                >
                  查看物流详情 →
                </button>
              </div>
            </section>
          )}

          {/* Shipping Address */}
          <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
            <h3 className="font-h3 text-h3 text-primary mb-4">收货信息</h3>
            <div className="flex items-start gap-3">
              <Icon name="location_on" size={20} className="text-on-surface-variant mt-0.5" />
              <div>
                <p className="font-label-sm text-label-sm text-primary mb-1">
                  {order.address.receiver}{' '}
                  <span className="text-on-surface-variant ml-2">{order.address.phone}</span>
                </p>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  {order.address.address}
                </p>
              </div>
            </div>
          </section>

          {/* Order Items */}
          <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
            <h3 className="font-h3 text-h3 text-primary mb-4">商品清单</h3>
            <div className="flex flex-col gap-4">
              {order.items.map((item, i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 py-3 border-b border-surface-variant last:border-b-0"
                >
                  <div className="w-16 h-16 bg-surface-container-low rounded flex-shrink-0" />
                  <div className="flex-grow">
                    <h4 className="font-label-sm text-label-sm text-primary">{item.name}</h4>
                    <p className="font-caption text-caption text-on-surface-variant">{item.spec}</p>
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
            <div className="flex justify-end pt-4 mt-4 border-t border-surface-variant">
              <span className="font-h3 text-h3 text-primary">
                合计: ¥{order.totalPrice.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'shipping' && (
        <ShippingView
          shipping={order.shipping}
          orderItems={order.items}
          address={order.address}
        />
      )}

      {activeTab === 'refund' && (
        <RefundView
          refund={order.refund}
          orderItems={order.items.map((item, i) => ({
            ...item,
            isRefundTarget: i === 1,
          }))}
        />
      )}
    </main>
  );
};

export default OrderDetailPage;
