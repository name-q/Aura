import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getErrorMessage } from '../../../services/api';
import { parseAmount, multiplyMoney } from '../../../utils/money';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';
import { Tabs } from '../../../components/ui/Tabs';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Loading } from '../../../components/ui/Loading';
import { toast } from '../../../components/ui/Toast';
import { orderService, type OrderData } from '../../../services/order';
import RefundView from './RefundView';
import ShippingView from './ShippingView';

const statusLabelMap: Record<string, string> = {
  PENDING_PAYMENT: '待付款',
  PENDING_SHIPMENT: '待发货',
  SHIPPED: '已发货',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
  REFUND_REQUESTED: '退款中',
  REFUNDED: '已退款',
};

const paymentMethodLabelMap: Record<string, string> = {
  balance: '账户余额',
  bank_transfer: '银行转账（企业网银）',
};

const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // 退款弹窗
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [refundSubmitting, setRefundSubmitting] = useState(false);

  // 凭证上传
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [voucherFile, setVoucherFile] = useState<File | null>(null);
  const [voucherPreview, setVoucherPreview] = useState<string | null>(null);
  const [voucherUploading, setVoucherUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchOrder = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await orderService.getOrderDetail(id);
      setOrder(data);
    } catch (err) {
      toast.error(getErrorMessage(err, '获取订单详情失败'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleCancel = async () => {
    if (!order || !window.confirm('确定要取消该订单吗？')) return;
    setActionLoading(true);
    try {
      await orderService.cancelOrder(order.id);
      toast.success('订单已取消');
      fetchOrder();
    } catch (err) {
      toast.error(getErrorMessage(err, '取消订单失败'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!order || !window.confirm('确认已收到商品？')) return;
    setActionLoading(true);
    try {
      await orderService.confirmOrder(order.id);
      toast.success('已确认收货');
      fetchOrder();
    } catch (err) {
      toast.error(getErrorMessage(err, '确认收货失败'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRefundSubmit = async () => {
    if (!order) return;
    if (!refundReason.trim()) {
      toast.warning('请填写退款原因');
      return;
    }
    setRefundSubmitting(true);
    try {
      await orderService.refundOrder(order.id, { reason: refundReason });
      toast.success('退款申请已提交');
      setRefundModalOpen(false);
      fetchOrder();
    } catch (err) {
      toast.error(getErrorMessage(err, '退款申请失败'));
    } finally {
      setRefundSubmitting(false);
    }
  };

  // 凭证上传相关
  const handleVoucherFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVoucherFile(file);
    // 图片预览
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setVoucherPreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setVoucherPreview(null);
    }
  };

  const handleVoucherUpload = async () => {
    if (!order || !voucherFile) {
      toast.warning('请选择凭证文件');
      return;
    }
    setVoucherUploading(true);
    try {
      await orderService.uploadVoucher(order.id, voucherFile);
      toast.success('凭证上传成功');
      setVoucherModalOpen(false);
      setVoucherFile(null);
      setVoucherPreview(null);
      fetchOrder();
    } catch (err) {
      toast.error(getErrorMessage(err, '凭证上传失败'));
    } finally {
      setVoucherUploading(false);
    }
  };

  const openVoucherModal = () => {
    setVoucherFile(null);
    setVoucherPreview(null);
    setVoucherModalOpen(true);
  };

  const formatPrice = (price: string | number): string => {
    const num = parseAmount(price);
    return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  if (loading) {
    return <Loading fullscreen />;
  }

  if (!order) {
    return (
      <main className="max-w-[1280px] mx-auto px-6 py-stack-lg text-center">
        <Icon name="error_outline" size={48} className="mx-auto mb-4 text-outline" />
        <p className="font-body-md text-body-md text-on-surface-variant">订单不存在或已被删除</p>
        <Link to="/account/orders" className="text-primary hover:underline mt-4 inline-block">
          返回订单列表
        </Link>
      </main>
    );
  }

  const tabItems: Array<{ key: string; label: string }> = [
    { key: 'overview', label: '订单概览' },
    ...(order.shipment ? [{ key: 'shipping', label: '物流信息' }] : []),
    ...(order.refund ? [{ key: 'refund', label: '退款详情' }] : []),
  ];

  const isBankTransfer = order.paymentMethod === 'bank_transfer';
  const hasVoucher = !!order.paymentVoucher;
  const showUploadVoucher = isBankTransfer && !hasVoucher && order.status === 'PENDING_PAYMENT';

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
              <h1 className="font-h3 text-h3 text-primary">
                {statusLabelMap[order.status] || order.status}
              </h1>
              {order.refund && (
                <span className="px-2 py-0.5 rounded bg-error-container text-on-error-container font-caption text-caption">
                  退款请求中
                </span>
              )}
            </div>
            <p className="font-caption text-caption text-on-surface-variant">
              订单号: {order.orderNo}
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          {(order.status === 'PENDING_SHIPMENT' || order.status === 'PENDING_PAYMENT') && (
            <Button variant="outline" loading={actionLoading} onClick={handleCancel}>
              取消订单
            </Button>
          )}
          {showUploadVoucher && (
            <Button variant="primary" onClick={openVoucherModal}>
              上传凭证
            </Button>
          )}
          {order.status === 'SHIPPED' && (
            <>
              <Button variant="primary" loading={actionLoading} onClick={handleConfirm}>
                确认收货
              </Button>
              <Button variant="outline" onClick={() => { setRefundReason(''); setRefundModalOpen(true); }}>
                申请退款
              </Button>
            </>
          )}
          {['PENDING_SHIPMENT', 'SHIPPED', 'COMPLETED'].includes(order.status) && (
            <Button variant="outline" onClick={() => navigate(`/account/invoice/apply?orderIds=${order.id}`)}>
              申请开票
            </Button>
          )}
          {order.status === 'COMPLETED' && (
            <Button variant="outline" onClick={() => { setRefundReason(''); setRefundModalOpen(true); }}>
              申请退款
            </Button>
          )}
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
                  <span className="font-h3 text-h3">{statusLabelMap[order.status] || order.status}</span>
                </div>
              </div>
              <div className="space-y-2 border-l border-surface-variant md:pl-8">
                <span className="font-caption text-caption text-on-surface-variant uppercase tracking-wider">
                  下单时间
                </span>
                <p className="font-body-md text-body-md">
                  {new Date(order.createdAt).toLocaleString('zh-CN')}
                </p>
              </div>
              <div className="space-y-2 border-l border-surface-variant md:pl-8">
                <span className="font-caption text-caption text-on-surface-variant uppercase tracking-wider">
                  支付方式
                </span>
                <div className="flex items-center gap-2">
                  <Icon
                    name={isBankTransfer ? 'account_balance' : 'account_balance_wallet'}
                    size={18}
                    className="text-on-surface-variant"
                  />
                  <p className="font-body-md text-body-md">
                    {paymentMethodLabelMap[order.paymentMethod || ''] || '余额支付'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Voucher Section - 银行转账订单 */}
          {isBankTransfer && (
            <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
              <h3 className="font-h3 text-h3 text-primary mb-4">支付凭证</h3>
              {hasVoucher ? (
                <div className="flex items-start gap-4">
                  <div className="w-40 h-40 border border-surface-variant rounded-lg overflow-hidden bg-surface-container-low flex items-center justify-center">
                    {order.paymentVoucher!.endsWith('.pdf') ? (
                      <div className="flex flex-col items-center gap-2">
                        <Icon name="picture_as_pdf" size={32} className="text-error" />
                        <span className="font-caption text-caption text-on-surface-variant">PDF 凭证</span>
                      </div>
                    ) : (
                      <img
                        src={order.paymentVoucher!}
                        alt="支付凭证"
                        className="w-full h-full object-contain cursor-pointer"
                        onClick={() => window.open(order.paymentVoucher!, '_blank')}
                      />
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <p className="font-label-sm text-label-sm text-green-600 flex items-center gap-1">
                      <Icon name="check_circle" size={16} />
                      凭证已上传
                    </p>
                    <a
                      href={order.paymentVoucher!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-caption text-caption text-primary hover:underline"
                    >
                      查看原图
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="w-40 h-40 border-2 border-dashed border-outline-variant rounded-lg flex flex-col items-center justify-center gap-2 text-on-surface-variant">
                    <Icon name="cloud_upload" size={32} />
                    <span className="font-caption text-caption">暂未上传凭证</span>
                  </div>
                  {order.status === 'PENDING_PAYMENT' && (
                    <Button variant="primary" size="sm" onClick={openVoucherModal}>
                      上传凭证
                    </Button>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Shipping Info Summary */}
          {order.shipment && (
            <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Icon name="local_shipping" size={20} className="text-primary" />
                  <div>
                    <p className="font-label-sm text-label-sm text-primary">
                      {order.shipment.company}
                    </p>
                    <p className="font-caption text-caption text-on-surface-variant">
                      运单号: {order.shipment.trackingNo}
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
                  {order.addressSnapshot.name}{' '}
                  <span className="text-on-surface-variant ml-2">{order.addressSnapshot.phone}</span>
                </p>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  {order.addressSnapshot.province} {order.addressSnapshot.city} {order.addressSnapshot.district} {order.addressSnapshot.detail}
                </p>
              </div>
            </div>
          </section>

          {/* Order Items */}
          <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
            <h3 className="font-h3 text-h3 text-primary mb-4">商品清单</h3>
            <div className="flex flex-col gap-4">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-4 py-3 border-b border-surface-variant last:border-b-0"
                >
                  <div className="w-16 h-16 bg-surface-container-low rounded flex-shrink-0 overflow-hidden">
                    {item.image ? (
                      <img src={item.image} alt={item.productName} className="w-full h-full object-cover rounded" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Icon name="inventory_2" size={20} className="text-outline" />
                      </div>
                    )}
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-label-sm text-label-sm text-primary">{item.productName}</h4>
                    <p className="font-caption text-caption text-on-surface-variant">
                      {Object.values(item.specsSnapshot || {}).join(' / ')}
                    </p>
                    <p className="font-caption text-caption text-on-surface-variant">
                      x{item.quantity}
                    </p>
                  </div>
                  <span className="font-body-md text-body-md text-primary font-medium">
                    ¥{multiplyMoney(item.price, item.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-end pt-4 mt-4 border-t border-surface-variant">
              <span className="font-h3 text-h3 text-primary">
                合计: ¥{formatPrice(order.totalAmount)}
              </span>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'shipping' && order.shipment && (
        <ShippingView
          shipping={{
            company: order.shipment.company,
            trackingNo: order.shipment.trackingNo,
            status: order.status === 'COMPLETED' ? 'delivered' : 'in_transit',
            timeline: [
              {
                title: `${order.shipment.company} 已揽件`,
                time: new Date(order.shipment.createdAt).toLocaleString('zh-CN'),
                isCurrent: true,
              },
            ],
          }}
          orderItems={order.items.map((item) => ({
            name: item.productName,
            spec: Object.values(item.specsSnapshot || {}).join(' / '),
            price: parseAmount(item.price),
            quantity: item.quantity,
            image: item.image || undefined,
          }))}
          address={{
            receiver: order.addressSnapshot.name,
            phone: order.addressSnapshot.phone,
            address: `${order.addressSnapshot.province} ${order.addressSnapshot.city} ${order.addressSnapshot.district} ${order.addressSnapshot.detail}`,
          }}
        />
      )}

      {activeTab === 'refund' && order.refund && (
        <RefundView
          refund={{
            status: order.refund.status === 'PENDING' ? 'pending' : order.refund.status === 'APPROVED' ? 'approved' : 'rejected',
            reason: order.refund.reason,
            message: order.refund.remark || '',
            amount: parseAmount(order.refund.amount),
            applyTime: new Date(order.refund.createdAt).toLocaleString('zh-CN'),
            attachments: 0,
          }}
          orderItems={order.items.map((item) => ({
            name: item.productName,
            spec: Object.values(item.specsSnapshot || {}).join(' / '),
            price: parseAmount(item.price),
            quantity: item.quantity,
            image: item.image || undefined,
            isRefundTarget: true,
          }))}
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

      {/* Voucher Upload Modal */}
      <Modal open={voucherModalOpen} onClose={() => setVoucherModalOpen(false)} title="上传支付凭证">
        <div className="flex flex-col gap-4">
          <p className="font-body-md text-body-md text-on-surface-variant">
            请上传银行转账凭证（支持 JPG、PNG、PDF 格式，最大 10MB）
          </p>
          <div
            className="border-2 border-dashed border-outline-variant rounded-lg p-8 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-primary hover:bg-surface-container-low transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            {voucherPreview ? (
              <img src={voucherPreview} alt="凭证预览" className="max-h-48 object-contain rounded" />
            ) : voucherFile ? (
              <div className="flex items-center gap-2">
                <Icon name="description" size={24} className="text-primary" />
                <span className="font-label-sm text-label-sm text-primary">{voucherFile.name}</span>
              </div>
            ) : (
              <>
                <Icon name="cloud_upload" size={40} className="text-outline" />
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  点击选择文件
                </span>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            className="hidden"
            onChange={handleVoucherFileChange}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setVoucherModalOpen(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              loading={voucherUploading}
              disabled={!voucherFile}
              onClick={handleVoucherUpload}
            >
              确认上传
            </Button>
          </div>
        </div>
      </Modal>
    </main>
  );
};

export default OrderDetailPage;
