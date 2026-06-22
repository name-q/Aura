import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { Tabs } from '../../components/ui/Tabs';
import { orderService, OrderData } from '../../services/order';
import { toast } from '../../components/ui/Toast';
import { getImageUrl } from '../../utils/image';

const tabItems = [
  { key: 'all', label: '全部' },
  { key: 'PENDING_SHIPMENT', label: '待发货' },
  { key: 'SHIPPED', label: '已发货' },
  { key: 'COMPLETED', label: '已完成' },
  { key: 'CANCELLED', label: '已取消' },
];

const statusLabelMap: Record<string, string> = {
  PENDING_PAYMENT: '待付款',
  PENDING_SHIPMENT: '待发货',
  SHIPPED: '已发货',
  COMPLETED: '已完成',
  REFUND_REQUESTED: '退款中',
  REFUNDED: '已退款',
  CANCELLED: '已取消',
};

const statusColorMap: Record<string, string> = {
  COMPLETED: 'bg-green-500',
  SHIPPED: 'bg-blue-500',
  PENDING_SHIPMENT: 'bg-yellow-500',
  PENDING_PAYMENT: 'bg-yellow-500',
  CANCELLED: 'bg-gray-400',
  REFUND_REQUESTED: 'bg-orange-500',
  REFUNDED: 'bg-gray-400',
};

const PurchasePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const pageSize = 10;

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params: { status?: string; page: number; pageSize: number } = { page, pageSize };
      if (activeTab !== 'all') {
        params.status = activeTab;
      }
      const res = await orderService.getOrders(params);
      setOrders(res.list);
      setTotal(res.total);
    } catch (e: any) {
      toast.error(e?.message || '获取采购单失败');
    } finally {
      setLoading(false);
    }
  }, [activeTab, page]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    setPage(1);
  }, [activeTab]);

  const handleRebuy = async (orderId: string) => {
    setActionLoading(orderId);
    try {
      await orderService.rebuyOrder(orderId);
      toast.success('商品已加入购物车');
    } catch (e: any) {
      toast.error(e?.message || '操作失败');
    } finally {
      setActionLoading(null);
    }
  };

  const totalPages = Math.ceil(total / pageSize);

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
          <p className="text-secondary mt-2">管理您的所有采购订单（共 {total} 条）</p>
        </div>
        <div className="flex gap-3">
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
        {loading ? (
          <div className="text-center py-20 text-on-surface-variant">
            <p className="font-body-md text-body-md">加载中...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20 text-on-surface-variant">
            <Icon name="inbox" size={48} className="mx-auto mb-4 text-outline" />
            <p className="font-body-md text-body-md">暂无相关采购单</p>
          </div>
        ) : (
          orders.map((order) => (
            <div
              key={order.id}
              className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0px_10px_30px_rgba(0,0,0,0.02)] hover:shadow-[0px_10px_30px_rgba(0,0,0,0.05)] transition-shadow"
            >
              {/* Order Header */}
              <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${statusColorMap[order.status] || 'bg-gray-400'}`} />
                    <span className="font-label-sm text-label-sm font-semibold">
                      {statusLabelMap[order.status] || order.status}
                    </span>
                  </div>
                  <span className="text-caption font-caption text-secondary">单号: {order.orderNo}</span>
                  <span className="text-caption font-caption text-secondary">
                    {new Date(order.createdAt).toLocaleString('zh-CN')}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-h3 text-h3 text-primary">
                    ¥{Number(order.totalAmount).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Order Items */}
              <div className="divide-y divide-gray-100">
                {order.items.map((item) => (
                  <div key={item.id} className="p-6 flex items-center gap-6">
                    <div className="w-20 h-20 bg-surface-container-low rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {item.image ? (
                        <img src={getImageUrl(item.image, { width: 400 })} alt={item.productName} className="w-full h-full object-cover" />
                      ) : (
                        <Icon name="inventory_2" size={28} className="text-outline" />
                      )}
                    </div>
                    <div className="flex-grow">
                      <h4 className="font-body-lg text-body-lg text-primary">{item.productName}</h4>
                      <p className="text-caption font-caption text-secondary mt-1">
                        规格: {Object.values(item.specsSnapshot || {}).join(' / ')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-body-md text-body-md">¥{Number(item.price).toLocaleString()}</p>
                      <p className="text-caption font-caption text-secondary mt-1">×{item.quantity} {(item as any).unit || '件'}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Footer */}
              <div className="p-6 bg-surface-container-low/30 flex justify-between items-center">
                <span className="text-caption font-caption text-secondary">
                  支付方式: 余额支付
                </span>
                <div className="flex gap-3">
                  {order.status === 'COMPLETED' && (
                    <button
                      onClick={() => handleRebuy(order.id)}
                      disabled={actionLoading === order.id}
                      className="px-4 py-2 bg-primary text-on-primary rounded text-label-sm font-label-sm hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-8">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1 border border-surface-variant rounded text-label-sm disabled:opacity-50 hover:bg-surface-container-low transition-colors"
          >
            上一页
          </button>
          <span className="font-caption text-caption text-on-surface-variant">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1 border border-surface-variant rounded text-label-sm disabled:opacity-50 hover:bg-surface-container-low transition-colors"
          >
            下一页
          </button>
        </div>
      )}
    </main>
  );
};

export default PurchasePage;
