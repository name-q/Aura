import React, { useState, useEffect, useCallback } from 'react';
import { getErrorMessage } from '../../../services/api';
import { parseAmount } from '../../../utils/money';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';
import { Tabs } from '../../../components/ui/Tabs';
import { Pagination } from '../../../components/ui/Pagination';
import { Loading } from '../../../components/ui/Loading';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { toast } from '../../../components/ui/Toast';
import { orderService, type OrderData } from '../../../services/order';
import { getImageUrl } from '../../../utils/image';

const tabItems = [
  { key: 'all', label: '全部' },
  { key: 'PENDING_PAYMENT', label: '待付款' },
  { key: 'PENDING_SHIPMENT', label: '待发货' },
  { key: 'SHIPPED', label: '待收货' },
  { key: 'COMPLETED', label: '已完成' },
  { key: 'CANCELLED', label: '已取消' },
  { key: 'REFUND_REQUESTED', label: '售后' },
];

const statusLabelMap: Record<string, string> = {
  PENDING_PAYMENT: '待付款',
  PENDING_SHIPMENT: '待发货',
  SHIPPED: '待收货',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
  REFUND_REQUESTED: '退款中',
  REFUNDED: '已退款',
};

const statusColorMap: Record<string, string> = {
  PENDING_PAYMENT: 'text-yellow-600',
  PENDING_SHIPMENT: 'text-blue-600',
  SHIPPED: 'text-indigo-600',
  COMPLETED: 'text-green-600',
  CANCELLED: 'text-gray-500',
  REFUND_REQUESTED: 'text-orange-600',
  REFUNDED: 'text-gray-500',
};

const PAGE_SIZE = 20;

const OrdersPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('status') || 'all';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // 退款弹窗
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [refundOrderId, setRefundOrderId] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundSubmitting, setRefundSubmitting] = useState(false);

  // 确认弹窗
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmText: string;
    variant: 'primary' | 'error';
    action: (() => Promise<void>) | null;
  }>({ open: false, title: '', message: '', confirmText: '确认', variant: 'primary', action: null });

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params: { page: number; pageSize: number; status?: string } = {
        page,
        pageSize: PAGE_SIZE,
      };
      if (activeTab !== 'all') {
        params.status = activeTab;
      }
      const res = await orderService.getOrders(params);
      setOrders(res.list);
      setTotal(res.total);
    } catch (err) {
      toast.error(getErrorMessage(err, '获取订单列表失败'));
    } finally {
      setLoading(false);
    }
  }, [page, activeTab]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleTabChange = (key: string) => {
    setActiveTab(key);
    setPage(1);
    if (key === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ status: key });
    }
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleCancel = (orderId: string) => {
    setConfirmModal({
      open: true,
      title: '取消订单',
      message: '确定要取消该订单吗？取消后无法恢复。',
      confirmText: '取消订单',
      variant: 'error',
      action: async () => {
        setActionLoading(orderId);
        try {
          await orderService.cancelOrder(orderId);
          toast.success('订单已取消');
          fetchOrders();
        } catch (err) {
          toast.error(getErrorMessage(err, '取消订单失败'));
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  const handleConfirm = (orderId: string) => {
    setConfirmModal({
      open: true,
      title: '确认收货',
      message: '确认已收到商品？确认后订单将完成。',
      confirmText: '确认收货',
      variant: 'primary',
      action: async () => {
        setActionLoading(orderId);
        try {
          await orderService.confirmOrder(orderId);
          toast.success('已确认收货');
          fetchOrders();
        } catch (err) {
          toast.error(getErrorMessage(err, '确认收货失败'));
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  const openRefundModal = (orderId: string) => {
    setRefundOrderId(orderId);
    setRefundReason('');
    setRefundModalOpen(true);
  };

  const handleRefundSubmit = async () => {
    if (!refundReason.trim()) {
      toast.warning('请填写退款原因');
      return;
    }
    setRefundSubmitting(true);
    try {
      await orderService.refundOrder(refundOrderId, { reason: refundReason });
      toast.success('退款申请已提交');
      setRefundModalOpen(false);
      fetchOrders();
    } catch (err) {
      toast.error(getErrorMessage(err, '退款申请失败'));
    } finally {
      setRefundSubmitting(false);
    }
  };

  const handleConfirmAction = async () => {
    if (confirmModal.action) {
      await confirmModal.action();
    }
    setConfirmModal(prev => ({ ...prev, open: false }));
  };

  const getOrderActions = (order: OrderData) => {
    const actions: React.ReactNode[] = [];
    const isLoading = actionLoading === order.id;

    if (order.status === 'PENDING_SHIPMENT') {
      actions.push(
        <Button
          key="cancel"
          variant="outline"
          size="sm"
          loading={isLoading}
          onClick={() => handleCancel(order.id)}
        >
          取消订单
        </Button>
      );
    }
    if (order.status === 'SHIPPED') {
      actions.push(
        <Button
          key="confirm"
          variant="primary"
          size="sm"
          loading={isLoading}
          onClick={() => handleConfirm(order.id)}
        >
          确认收货
        </Button>
      );
      if (!order.hasInvoice && !order.hasPendingRefund) actions.push(
        <Button
          key="refund"
          variant="outline"
          size="sm"
          onClick={() => openRefundModal(order.id)}
        >
          申请退款
        </Button>
      );
    }
    if (order.status === 'COMPLETED' && !order.hasInvoice && !order.hasPendingRefund) {
      actions.push(
        <Button
          key="refund"
          variant="outline"
          size="sm"
          onClick={() => openRefundModal(order.id)}
        >
          申请退款
        </Button>
      );
    }

    actions.push(
      <Link
        key="detail"
        to={`/order/detail/${order.id}`}
        className="inline-flex items-center justify-center px-4 py-2 border border-outline-variant rounded text-caption font-label-sm text-primary leading-none hover:bg-surface-container-low transition-all"
      >
        查看详情
      </Link>
    );

    return actions;
  };

  const formatPrice = (price: string | number) => {
    const num = parseAmount(price);
    return num.toLocaleString('zh-CN', { minimumFractionDigits: 2 });
  };

  return (
    <div className="flex flex-col gap-stack-md pb-20 md:pb-0">
      <div className="flex justify-between items-center">
        <h2 className="font-h3 text-h3 text-primary">我的订单</h2>
        <span className="font-caption text-caption text-on-surface-variant">
          共 {total} 个订单
        </span>
      </div>

      {/* Tabs */}
      <Tabs items={tabItems} activeKey={activeTab} onChange={handleTabChange} />

      {/* Order List */}
      {loading ? (
        <Loading fullscreen />
      ) : (
        <div className="flex flex-col gap-4">
          {orders.length === 0 ? (
            <div className="text-center py-16 text-on-surface-variant bg-surface-container-lowest border border-surface-variant rounded-lg">
              <Icon name="inbox" size={48} className="mx-auto mb-4 text-outline" />
              <p className="font-body-md text-body-md">暂无相关订单</p>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="bg-surface-container-lowest border border-surface-variant rounded-lg overflow-hidden hover:shadow-[0px_4px_12px_rgba(0,0,0,0.04)] transition-shadow"
              >
                {/* Order Header */}
                <div className="px-4 md:px-6 py-3 md:py-4 border-b border-surface-variant flex flex-col md:flex-row justify-between items-start md:items-center gap-2 bg-surface-container-low/50">
                  <div className="flex items-center gap-4 flex-wrap">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {new Date(order.createdAt).toLocaleString('zh-CN')}
                    </span>
                    <span className="font-caption text-caption text-secondary">
                      订单号: {order.orderNo}
                    </span>
                  </div>
                  <span className={`font-label-sm text-label-sm font-semibold ${statusColorMap[order.status] || 'text-gray-500'}`}>
                    {statusLabelMap[order.status] || order.status}
                  </span>
                </div>

                {/* Order Items */}
                <div className="divide-y divide-surface-variant">
                  {order.items.map((item) => (
                    <div key={item.id} className="px-4 md:px-6 py-4 flex items-center gap-3 md:gap-4">
                      <div className="w-14 h-14 md:w-16 md:h-16 bg-surface-container-low rounded flex-shrink-0 flex items-center justify-center overflow-hidden">
                        {item.image ? (
                          <img src={getImageUrl(item.image, { width: 400 })} alt={item.productName} className="w-full h-full object-cover rounded" />
                        ) : (
                          <Icon name="inventory_2" size={24} className="text-outline" />
                        )}
                      </div>
                      <div className="flex-grow min-w-0">
                        <h4 className="font-label-sm text-label-sm text-primary truncate">{item.productName}</h4>
                        <p className="font-caption text-caption text-secondary mt-1">
                          {Object.values(item.specsSnapshot || {}).join(' / ')}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-label-sm text-label-sm text-on-surface">¥{formatPrice(item.price)}</p>
                        <p className="font-caption text-caption text-secondary">×{item.quantity} {(item as any).unit || '件'}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Order Footer */}
                <div className="px-4 md:px-6 py-3 md:py-4 border-t border-surface-variant flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <span className="font-body-md text-body-md text-on-surface">
                    合计: <span className="font-h3 text-h3 text-primary">¥{formatPrice(order.totalAmount)}</span>
                  </span>
                  <div className="flex flex-wrap gap-2 md:gap-3">
                    {getOrderActions(order)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Pagination */}
      {!loading && total > PAGE_SIZE && (
        <Pagination
          current={page}
          total={total}
          pageSize={PAGE_SIZE}
          onChange={handlePageChange}
        />
      )}

      {/* Refund Modal */}
      <Modal open={refundModalOpen} onClose={() => setRefundModalOpen(false)} title="申请退款">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className="font-label-sm text-label-sm text-on-surface">退款原因</label>
            <textarea
              className="w-full h-32 bg-surface-bright border border-outline-variant rounded-lg p-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors resize-none"
              placeholder="请描述退款原因..."
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setRefundModalOpen(false)}>
              取消
            </Button>
            <Button variant="primary" loading={refundSubmitting} onClick={handleRefundSubmit}>
              提交申请
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirm Modal */}
      <ConfirmModal
        open={confirmModal.open}
        onClose={() => setConfirmModal(prev => ({ ...prev, open: false }))}
        onConfirm={handleConfirmAction}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        variant={confirmModal.variant}
        loading={!!actionLoading}
      />
    </div>
  );
};

export default OrdersPage;
