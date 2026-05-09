import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';
import { Tabs } from '../../../components/ui/Tabs';

interface OrderItem {
  name: string;
  spec: string;
  price: number;
  quantity: number;
  image: string;
}

interface Order {
  id: string;
  orderNo: string;
  status: 'pending' | 'shipped' | 'delivered' | 'completed' | 'refunding' | 'cancelled';
  statusLabel: string;
  createTime: string;
  totalAmount: number;
  items: OrderItem[];
}

const mockOrders: Order[] = [
  {
    id: '1',
    orderNo: 'ORD-20240515-001',
    status: 'pending',
    statusLabel: '待付款',
    createTime: '2024-05-15 10:30',
    totalAmount: 4998,
    items: [
      { name: 'Aura Studio 无线降噪耳机', spec: '星空银', price: 2499, quantity: 2, image: '' },
    ],
  },
  {
    id: '2',
    orderNo: 'ORD-20240514-002',
    status: 'pending',
    statusLabel: '待付款',
    createTime: '2024-05-14 16:20',
    totalAmount: 899,
    items: [
      { name: 'Aura Flex 便携键盘', spec: '深空灰 / 蓝牙5.0', price: 899, quantity: 1, image: '' },
    ],
  },
  {
    id: '3',
    orderNo: 'ORD-20240512-003',
    status: 'shipped',
    statusLabel: '待发货',
    createTime: '2024-05-12 14:30',
    totalAmount: 16999,
    items: [
      { name: 'MacBook Pro 14英寸 M3 Pro', spec: '深空黑 / 18GB / 512GB', price: 16999, quantity: 1, image: '' },
    ],
  },
  {
    id: '4',
    orderNo: 'ORD-20240510-004',
    status: 'delivered',
    statusLabel: '待收货',
    createTime: '2024-05-10 09:15',
    totalAmount: 1898,
    items: [
      { name: 'Aura Kinetic 跑鞋 - 极影红', spec: '42码 / 运动透气', price: 1299, quantity: 1, image: '' },
      { name: 'Aura Core 智能扩展坞', spec: '深空灰 / 8合1接口', price: 599, quantity: 1, image: '' },
    ],
  },
  {
    id: '5',
    orderNo: 'ORD-20240508-005',
    status: 'delivered',
    statusLabel: '待收货',
    createTime: '2024-05-08 11:45',
    totalAmount: 3299,
    items: [
      { name: 'Aura Vision 4K 显示器', spec: '27英寸 / Type-C', price: 3299, quantity: 1, image: '' },
    ],
  },
  {
    id: '6',
    orderNo: 'ORD-20240505-006',
    status: 'delivered',
    statusLabel: '待收货',
    createTime: '2024-05-05 15:00',
    totalAmount: 599,
    items: [
      { name: 'Aura Core 智能扩展坞', spec: '银色 / 8合1接口', price: 599, quantity: 1, image: '' },
    ],
  },
  {
    id: '7',
    orderNo: 'ORD-20240501-007',
    status: 'completed',
    statusLabel: '已完成',
    createTime: '2024-05-01 08:30',
    totalAmount: 12800,
    items: [
      { name: 'Herman Miller Aeron 高管版', spec: '石墨色 / 标准版', price: 12800, quantity: 1, image: '' },
    ],
  },
  {
    id: '8',
    orderNo: 'ORD-20240428-008',
    status: 'refunding',
    statusLabel: '退款/售后',
    createTime: '2024-04-28 14:00',
    totalAmount: 2499,
    items: [
      { name: 'Aura Studio 无线降噪耳机', spec: '曜石黑', price: 2499, quantity: 1, image: '' },
    ],
  },
];

const tabItems = [
  { key: 'all', label: '全部订单' },
  { key: 'pending', label: '待付款' },
  { key: 'shipped', label: '待发货' },
  { key: 'delivered', label: '待收货' },
  { key: 'completed', label: '已完成' },
  { key: 'refunding', label: '退款/售后' },
];

const statusColorMap: Record<string, string> = {
  pending: 'text-yellow-600',
  shipped: 'text-blue-600',
  delivered: 'text-indigo-600',
  completed: 'text-green-600',
  refunding: 'text-orange-600',
  cancelled: 'text-gray-500',
};

const OrdersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('status') || 'all';
  const [activeTab, setActiveTab] = useState(initialTab);

  const filteredOrders = activeTab === 'all'
    ? mockOrders
    : mockOrders.filter((o) => o.status === activeTab);

  return (
    <div className="flex flex-col gap-stack-md">
      <div className="flex justify-between items-center">
        <h2 className="font-h3 text-h3 text-primary">我的订单</h2>
        <span className="font-caption text-caption text-on-surface-variant">
          共 {filteredOrders.length} 个订单
        </span>
      </div>

      {/* Tabs */}
      <Tabs items={tabItems} activeKey={activeTab} onChange={setActiveTab} />

      {/* Order List */}
      <div className="flex flex-col gap-4">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-16 text-on-surface-variant bg-surface-container-lowest border border-surface-variant rounded-lg">
            <Icon name="inbox" size={48} className="mx-auto mb-4 text-outline" />
            <p className="font-body-md text-body-md">暂无相关订单</p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-surface-container-lowest border border-surface-variant rounded-lg overflow-hidden hover:shadow-[0px_4px_12px_rgba(0,0,0,0.04)] transition-shadow"
            >
              {/* Order Header */}
              <div className="px-6 py-4 border-b border-surface-variant flex flex-col md:flex-row justify-between items-start md:items-center gap-2 bg-surface-container-low/50">
                <div className="flex items-center gap-4 flex-wrap">
                  <span className="font-label-sm text-label-sm text-on-surface-variant">
                    {order.createTime}
                  </span>
                  <span className="font-caption text-caption text-secondary">
                    订单号: {order.orderNo}
                  </span>
                </div>
                <span className={`font-label-sm text-label-sm font-semibold ${statusColorMap[order.status]}`}>
                  {order.statusLabel}
                </span>
              </div>

              {/* Order Items */}
              <div className="divide-y divide-surface-variant">
                {order.items.map((item, idx) => (
                  <div key={idx} className="px-6 py-4 flex items-center gap-4">
                    <div className="w-16 h-16 bg-surface-container-low rounded flex-shrink-0 flex items-center justify-center">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover rounded" />
                      ) : (
                        <Icon name="inventory_2" size={24} className="text-outline" />
                      )}
                    </div>
                    <div className="flex-grow min-w-0">
                      <h4 className="font-label-sm text-label-sm text-primary truncate">{item.name}</h4>
                      <p className="font-caption text-caption text-secondary mt-1">{item.spec}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-label-sm text-label-sm text-on-surface">¥{item.price.toLocaleString()}</p>
                      <p className="font-caption text-caption text-secondary">x{item.quantity}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Footer */}
              <div className="px-6 py-4 border-t border-surface-variant flex justify-between items-center">
                <span className="font-body-md text-body-md text-on-surface">
                  合计: <span className="font-h3 text-h3 text-primary">¥{order.totalAmount.toLocaleString()}</span>
                </span>
                <div className="flex gap-3">
                  {order.status === 'pending' && (
                    <button className="px-4 py-2 bg-primary text-on-primary rounded text-label-sm font-label-sm hover:opacity-90 transition-opacity">
                      去付款
                    </button>
                  )}
                  {order.status === 'delivered' && (
                    <button className="px-4 py-2 bg-primary text-on-primary rounded text-label-sm font-label-sm hover:opacity-90 transition-opacity">
                      确认收货
                    </button>
                  )}
                  {order.status === 'completed' && (
                    <button className="px-4 py-2 border border-outline-variant rounded text-label-sm font-label-sm hover:bg-surface-container-low transition-all">
                      再次购买
                    </button>
                  )}
                  <Link
                    to={`/order/detail/${order.id}`}
                    className="px-4 py-2 border border-outline-variant rounded text-label-sm font-label-sm hover:bg-surface-container-low transition-all"
                  >
                    查看详情
                  </Link>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default OrdersPage;
