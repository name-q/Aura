import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { Tabs } from '../../components/ui/Tabs';

interface PurchaseOrder {
  id: string;
  orderNo: string;
  status: 'completed' | 'shipped' | 'pending' | 'cancelled';
  statusLabel: string;
  createTime: string;
  payMethod: string;
  totalAmount: number;
  items: {
    name: string;
    spec: string;
    price: number;
    quantity: number;
    image: string;
  }[];
}

const mockOrders: PurchaseOrder[] = [
  {
    id: '1',
    orderNo: 'PO-20240512-8829',
    status: 'completed',
    statusLabel: '已完成',
    createTime: '2024-05-12 14:30',
    payMethod: '余额支付',
    totalAmount: 1898,
    items: [
      { name: 'Aura Kinetic 跑鞋 - 极影红', spec: '42码 / 运动透气', price: 1299, quantity: 1, image: '' },
      { name: 'Aura Core 智能扩展坞', spec: '深空灰 / 8合1接口', price: 599, quantity: 1, image: '' },
    ],
  },
  {
    id: '2',
    orderNo: 'PO-20240510-7721',
    status: 'shipped',
    statusLabel: '已发货',
    createTime: '2024-05-10 09:15',
    payMethod: '企业网银',
    totalAmount: 16999,
    items: [
      { name: 'MacBook Pro 14英寸 M3 Pro', spec: '深空黑 / 18GB / 512GB', price: 16999, quantity: 1, image: '' },
    ],
  },
  {
    id: '3',
    orderNo: 'PO-20240508-6653',
    status: 'pending',
    statusLabel: '待付款',
    createTime: '2024-05-08 16:45',
    payMethod: '-',
    totalAmount: 4998,
    items: [
      { name: 'Aura Studio 无线降噪耳机', spec: '星空银', price: 2499, quantity: 2, image: '' },
    ],
  },
  {
    id: '4',
    orderNo: 'PO-20240501-5540',
    status: 'cancelled',
    statusLabel: '已取消',
    createTime: '2024-05-01 11:20',
    payMethod: '-',
    totalAmount: 3299,
    items: [
      { name: 'Aura Vision 4K 显示器', spec: '27英寸 / Type-C', price: 3299, quantity: 1, image: '' },
    ],
  },
];

const tabItems = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待付款' },
  { key: 'shipped', label: '已发货' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
];

const statusColorMap: Record<string, string> = {
  completed: 'bg-green-500',
  shipped: 'bg-blue-500',
  pending: 'bg-yellow-500',
  cancelled: 'bg-gray-400',
};

const PurchasePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('all');

  const filteredOrders = activeTab === 'all'
    ? mockOrders
    : mockOrders.filter((o) => o.status === activeTab);

  return (
    <main className="max-w-[1280px] mx-auto px-6 py-12">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
        <div>
          <nav className="flex items-center gap-2 text-gray-400 text-caption font-caption mb-4">
            <Link to="/account" className="hover:text-primary transition-colors">我的账户</Link>
            <Icon name="chevron_right" size={14} />
            <span className="text-on-surface">采购单</span>
          </nav>
          <h1 className="font-h1 text-h1 text-primary">采购单</h1>
          <p className="text-secondary mt-2">管理您的所有采购订单</p>
        </div>
        <div className="flex gap-3">
          <button className="px-6 py-3 border border-outline-variant rounded-lg text-label-sm font-label-sm hover:bg-surface-container-low transition-all">
            导出记录
          </button>
          <Link
            to="/"
            className="px-6 py-3 bg-primary text-on-primary rounded-lg text-label-sm font-label-sm active:scale-95 transition-all inline-flex items-center gap-2"
          >
            <Icon name="add" size={18} />
            新建采购
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <Tabs items={tabItems} activeKey={activeTab} onChange={setActiveTab} className="mb-8" />

      {/* Order List */}
      <div className="space-y-6">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-20 text-on-surface-variant">
            <Icon name="inbox" size={48} className="mx-auto mb-4 text-outline" />
            <p className="font-body-md text-body-md">暂无相关采购单</p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0px_10px_30px_rgba(0,0,0,0.02)] hover:shadow-[0px_10px_30px_rgba(0,0,0,0.05)] transition-shadow"
            >
              {/* Order Header */}
              <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${statusColorMap[order.status]}`} />
                    <span className="font-label-sm text-label-sm font-semibold">{order.statusLabel}</span>
                  </div>
                  <span className="text-caption font-caption text-secondary">单号: {order.orderNo}</span>
                  <span className="text-caption font-caption text-secondary">{order.createTime}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-h3 text-h3 text-primary">¥{order.totalAmount.toLocaleString()}</span>
                </div>
              </div>

              {/* Order Items */}
              <div className="divide-y divide-gray-100">
                {order.items.map((item, idx) => (
                  <div key={idx} className="p-6 flex items-center gap-6">
                    <div className="w-20 h-20 bg-surface-container-low rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <Icon name="inventory_2" size={28} className="text-outline" />
                      )}
                    </div>
                    <div className="flex-grow">
                      <h4 className="font-body-lg text-body-lg text-primary">{item.name}</h4>
                      <p className="text-caption font-caption text-secondary mt-1">规格: {item.spec}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-body-md text-body-md">¥{item.price.toLocaleString()}</p>
                      <p className="text-caption font-caption text-secondary mt-1">x {item.quantity}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Footer */}
              <div className="p-6 bg-surface-container-low/30 flex justify-between items-center">
                <span className="text-caption font-caption text-secondary">
                  支付方式: {order.payMethod}
                </span>
                <div className="flex gap-3">
                  {order.status === 'completed' && (
                    <button className="px-4 py-2 bg-primary text-on-primary rounded text-label-sm font-label-sm hover:opacity-90 transition-opacity">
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
    </main>
  );
};

export default PurchasePage;
