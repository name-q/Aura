import React, { useState, useEffect } from 'react';
import {
  Card, Button, Space, Tag, Spin, message, Breadcrumb, Timeline, Alert, Select,
  Modal, Input, Form, Image,
} from 'antd';
import {
  ArrowLeftOutlined, PrinterOutlined, CheckOutlined, CloseOutlined,
  SendOutlined, ExclamationCircleOutlined,
  CarOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { getOrder, shipOrder, handleRefund, verifyPayment, type Order } from '@/services/order';
import { getEnabledCarriers } from '@/services/shippingCarrier';
import dayjs from 'dayjs';
import './Detail.less';

const statusMap: Record<string, { text: string; color: string }> = {
  PENDING_PAYMENT: { text: '待付款', color: 'default' },
  PENDING_SHIPMENT: { text: '待发货', color: 'processing' },
  SHIPPED: { text: '已发货', color: 'cyan' },
  COMPLETED: { text: '已完成', color: 'success' },
  REFUND_REQUESTED: { text: '退款申请中', color: 'warning' },
  REFUNDED: { text: '已退款', color: 'error' },
  CANCELLED: { text: '已取消', color: 'default' },
};

const paymentMethodMap: Record<string, string> = {
  balance: '账户余额',
  bank_transfer: '银行转账（企业网银）',
  BALANCE: '账户余额',
  BANK_TRANSFER: '银行转账（企业网银）',
};

const OrderDetail: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [shipModal, setShipModal] = useState(false);
  const [shipForm] = Form.useForm();
  const [shipLoading, setShipLoading] = useState(false);
  const [carriers, setCarriers] = useState<Array<{ id: string; name: string; trackingUrl: string | null }>>([]);
  const [rejectModal, setRejectModal] = useState<'voucher' | 'refund' | null>(null);
  const [rejectRemark, setRejectRemark] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchOrder = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res: any = await getOrder(id);
      setOrder(res.data);
    } catch (e: any) {
      message.error(e.message || '加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrder(); }, [id]);
  useEffect(() => {
    getEnabledCarriers().then((res: any) => setCarriers(res.data || [])).catch(() => {});
  }, []);

  // 发货
  const handleShip = async () => {
    try {
      const values = await shipForm.validateFields();
      if (values.company !== '自配送' && !values.trackingNo?.trim()) {
        message.warning('请输入快递单号');
        return;
      }
      setShipLoading(true);
      await shipOrder(order!.id, { company: values.company, trackingNo: values.trackingNo || '' });
      message.success('发货成功');
      setShipModal(false);
      shipForm.resetFields();
      fetchOrder();
    } catch (e: any) {
      if (!e.errorFields) message.error(e.message);
    } finally {
      setShipLoading(false);
    }
  };

  // 凭证审核
  const handleVerifyPayment = async (action: 'approve' | 'reject') => {
    if (action === 'reject' && !rejectRemark.trim()) {
      message.warning('请填写驳回理由');
      return;
    }
    setActionLoading(true);
    try {
      await verifyPayment(order!.id, { action, remark: rejectRemark || undefined });
      message.success(action === 'approve' ? '审核通过' : '已驳回');
      setRejectModal(null);
      setRejectRemark('');
      fetchOrder();
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setActionLoading(false);
    }
  };

  // 退款处理
  const handleRefundAction = async (action: 'approve' | 'reject') => {
    if (action === 'reject' && !rejectRemark.trim()) {
      message.warning('请填写拒绝理由');
      return;
    }
    setActionLoading(true);
    try {
      await handleRefund(order!.id, { action, remark: rejectRemark || undefined });
      message.success(action === 'approve' ? '退款成功' : '已拒绝退款');
      setRejectModal(null);
      setRejectRemark('');
      fetchOrder();
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setActionLoading(false);
    }
  };

  // 生成时间线数据
  const getTimelineItems = () => {
    if (!order) return [];
    const items: { time: string; content: string; color?: string }[] = [];

    items.push({ time: order.createdAt, content: '订单创建' });

    if (order.paymentVoucher && order.status === 'PENDING_PAYMENT') {
      items.push({ time: order.updatedAt, content: '用户上传了转账凭证，等待审核' });
    }

    if (order.paidAt) {
      items.push({ time: order.paidAt, content: '支付完成' });
    }

    if (order.shippedAt) {
      items.push({ time: order.shippedAt, content: `商家已发货${order.shipment ? ` (${order.shipment.company} ${order.shipment.trackingNo})` : ''}` });
    }

    if (order.completedAt) {
      items.push({ time: order.completedAt, content: '订单完成', color: 'green' });
    }

    if (order.refunds && order.refunds.length > 0) {
      for (const refund of order.refunds) {
        items.push({ time: refund.createdAt, content: `客户发起退款申请：${refund.reason}（¥${Number(refund.amount).toFixed(2)}）` });
        if (refund.status === 'APPROVED') {
          items.push({ time: refund.updatedAt, content: '退款已批准', color: 'red' });
        } else if (refund.status === 'REJECTED') {
          items.push({ time: refund.updatedAt, content: `退款被拒绝${refund.remark ? '：' + refund.remark : ''}` });
        }
      }
    }

    if (order.status === 'CANCELLED') {
      items.push({ time: order.updatedAt, content: '订单已取消' });
    }

    // 按时间倒序
    items.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
    return items;
  };

  // 解析地址
  const formatAddress = (snapshot: any) => {
    if (!snapshot) return '-';
    if (typeof snapshot === 'string') return snapshot;
    const { province, city, district, detail, receiverName, receiverPhone } = snapshot;
    const addr = [province, city, district, detail].filter(Boolean).join(' ');
    const contact = [receiverName, receiverPhone].filter(Boolean).join(' ');
    return contact ? `${contact}\n${addr}` : addr;
  };

  // 解析规格
  const formatSpecs = (specs: any): string[] => {
    if (!specs) return [];
    if (typeof specs === 'string') {
      try { specs = JSON.parse(specs); } catch { return [specs]; }
    }
    if (Array.isArray(specs)) return specs.map((s: any) => typeof s === 'string' ? s : `${s.name || s.key}: ${s.value}`);
    if (typeof specs === 'object') return Object.entries(specs).map(([k, v]) => `${k}: ${v}`);
    return [];
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <p>订单不存在</p>
        <Button onClick={() => navigate('/orders')}>返回列表</Button>
      </div>
    );
  }

  const statusInfo = statusMap[order.status] || { text: order.status, color: 'default' };
  const timelineItems = getTimelineItems();
  const showVoucherReview = order.status === 'PENDING_PAYMENT' && order.paymentMethod?.toLowerCase() === 'bank_transfer' && order.paymentVoucher;
  const showVoucherReadonly = !showVoucherReview && order.paymentMethod?.toLowerCase() === 'bank_transfer' && order.paymentVoucher;
  const showShipAction = order.status === 'PENDING_SHIPMENT';
  const pendingRefund = order.refunds?.find(r => r.status === 'PENDING');
  const showRefundAlert = order.status === 'REFUND_REQUESTED' && pendingRefund;

  return (
    <div className="order-detail-page">
      {/* 页头 */}
      <div className="page-header">
        <Breadcrumb className="breadcrumb" items={[
          { title: <a onClick={() => navigate('/orders')}>订单管理</a> },
          { title: '订单详情' },
        ]} />
        <div className="header-row">
          <div>
            <div className="title-area">
              <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/orders')} />
              <h2>订单 #{order.orderNo}</h2>
              <Tag color={statusInfo.color}>{statusInfo.text}</Tag>
            </div>
            <div className="meta">下单时间: {dayjs(order.createdAt).format('YYYY年MM月DD日 HH:mm')}</div>
          </div>
          <Space>
            {showShipAction && (
              <Button type="primary" icon={<SendOutlined />} onClick={() => setShipModal(true)}>
                确认发货
              </Button>
            )}
            <Button icon={<PrinterOutlined />} onClick={() => window.print()}>打印</Button>
          </Space>
        </div>
      </div>

      {/* 退款 Alert Banner */}
      {showRefundAlert && (
        <Alert
          className="refund-alert"
          type="warning"
          showIcon
          icon={<ExclamationCircleOutlined />}
          message="客户发起退款申请"
          description={
            <div className="refund-content">
              <div className="refund-reason">
                <span className="label">退款原因:</span>
                {pendingRefund!.reason}
              </div>
              <div className="refund-amount">
                申请金额: ¥{Number(pendingRefund!.amount).toFixed(2)}
              </div>
              <Space>
                <Button
                  type="primary"
                  danger
                  icon={<CheckOutlined />}
                  loading={actionLoading}
                  onClick={() => handleRefundAction('approve')}
                >
                  批准退款
                </Button>
                <Button
                  icon={<CloseOutlined />}
                  onClick={() => setRejectModal('refund')}
                >
                  拒绝退款
                </Button>
              </Space>
            </div>
          }
        />
      )}

      {/* Bento Grid */}
      <div className="bento-grid">
        {/* 左列 */}
        <div className="left-col">
          {/* 商品清单 */}
          <Card className="detail-card" title={`商品清单 (${order.items.length})`}>
            {order.items.map((item) => (
              <div key={item.id} className="product-item">
                {item.image ? (
                  <img className="product-img" src={item.image} alt={item.productName} />
                ) : (
                  <div className="product-img" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ccc', fontSize: 12 }}>
                    无图
                  </div>
                )}
                <div className="product-info">
                  <div className="product-name">{item.productName}</div>
                  <div className="product-specs">
                    {formatSpecs(item.specsSnapshot).map((s, i) => (
                      <span key={i} className="spec-tag">{s}</span>
                    ))}
                  </div>
                  <div className="product-meta">
                    <span>数量: {item.quantity}</span>
                    <span className="product-price">¥{Number(item.price).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            ))}
          </Card>

          {/* 客户信息 + 配送信息 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <Card className="detail-card customer-card" title="客户信息">
              <div className="customer-header">
                <div className="avatar">
                  {(order.user.realName || '?').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="customer-name">{order.user.realName}</div>
                  <div className="customer-label">{order.enterprise.name}</div>
                </div>
              </div>
              <div className="info-row">
                <span className="label">用户名</span>
                <span className="value">{order.user.username}</span>
              </div>
              {order.user.phone && (
                <div className="info-row">
                  <span className="label">电话</span>
                  <span className="value">{order.user.phone}</span>
                </div>
              )}
            </Card>

            <Card className="detail-card shipping-card" title="配送信息">
              <div className="address-text" style={{ whiteSpace: 'pre-line' }}>
                {formatAddress(order.addressSnapshot)}
              </div>
              {order.shipment && (
                <div className="logistics-info">
                  <div className="logistics-row">
                    <span className="label">快递公司</span>
                    <span className="value">{order.shipment.company}</span>
                  </div>
                  <div className="logistics-row">
                    <span className="label">快递单号</span>
                    <span className="value">{order.shipment.trackingNo}</span>
                  </div>
                </div>
              )}
              {!order.shipment && order.status === 'PENDING_SHIPMENT' && (
                <div style={{ color: '#999', fontSize: 13 }}>等待商家发货</div>
              )}
            </Card>
          </div>

          {/* 凭证审核区（银行转账待审核时显示） */}
          {showVoucherReview && (
            <Card className="detail-card voucher-review-card" title="转账凭证审核">
              <Image
                src={order.paymentVoucher!}
                alt="转账凭证"
                style={{ width: '100%', maxHeight: 400, objectFit: 'contain' }}
                fallback="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTk5IiBmb250LXNpemU9IjE0Ij7lh63or4Hlm77niYc8L3RleHQ+PC9zdmc+"
              />
              <div className="review-actions">
                <Space>
                  <Button
                    type="primary"
                    icon={<CheckOutlined />}
                    loading={actionLoading}
                    onClick={() => handleVerifyPayment('approve')}
                  >
                    审核通过
                  </Button>
                  <Button
                    danger
                    icon={<CloseOutlined />}
                    onClick={() => setRejectModal('voucher')}
                  >
                    驳回
                  </Button>
                </Space>
              </div>
            </Card>
          )}
          {/* 支付凭证只读展示（已审核通过的银行转账订单） */}
          {showVoucherReadonly && (
            <Card className="detail-card" title="支付凭证">
              <Image
                src={order.paymentVoucher!}
                alt="支付凭证"
                style={{ maxWidth: 360, maxHeight: 400, objectFit: "contain" }}
              />
            </Card>
          )}

          {/* 物流追踪（已发货时显示） */}
          {order.status === 'SHIPPED' && order.shipment && (
            <Card className="detail-card" title="物流追踪">
              <div style={{ padding: '12px', background: '#fafafa', borderRadius: 8, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
                <CarOutlined style={{ fontSize: 20, color: '#666' }} />
                <div>
                  <div style={{ fontWeight: 500 }}>{order.shipment.company}</div>
                  <div style={{ fontSize: 12, color: '#999', fontFamily: 'monospace' }}>{order.shipment.trackingNo}</div>
                </div>
              </div>
              <Timeline
                items={[
                  { color: 'blue', children: <><div style={{ fontSize: 13 }}>运输中</div><div style={{ fontSize: 12, color: '#999' }}>{dayjs(order.shippedAt).format('YYYY-MM-DD HH:mm')}</div></> },
                  { color: 'gray', children: <><div style={{ fontSize: 13 }}>商家已发货</div><div style={{ fontSize: 12, color: '#999' }}>{dayjs(order.shippedAt).format('YYYY-MM-DD HH:mm')}</div></> },
                ]}
              />
            </Card>
          )}
        </div>

        {/* 右列 */}
        <div className="right-col">
          {/* 订单结算 */}
          <Card className="detail-card payment-card" title="订单结算">
            <div className="summary-row">
              <span className="label">商品总价</span>
              <span className="value">¥{Number(order.totalAmount).toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span className="label">运费</span>
              <span className="value">¥0.00</span>
            </div>
            <div className="summary-row">
              <span className="label">优惠</span>
              <span className="value">-¥0.00</span>
            </div>
            <div className="summary-row total">
              <span className="label">实付金额</span>
              <span className="value">¥{Number(order.totalAmount).toFixed(2)}</span>
            </div>
            <div className="payment-method">
              <div className="method-label">支付方式</div>
              <div className="method-value">
                {paymentMethodMap[order.paymentMethod || ''] || order.paymentMethod || '-'}
              </div>
              {order.paidAt && (
                <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
                  支付时间: {dayjs(order.paidAt).format('YYYY-MM-DD HH:mm:ss')}
                </div>
              )}
            </div>
          </Card>

          {/* 订单动态时间线 */}
          <Card className="detail-card timeline-card" title="订单动态">
            <Timeline
              items={timelineItems.map((item, idx) => ({
                color: idx === 0 ? 'blue' : (item.color || 'gray'),
                children: (
                  <>
                    <div className="timeline-time">{dayjs(item.time).format('YYYY-MM-DD HH:mm:ss')}</div>
                    <div className="timeline-content">{item.content}</div>
                  </>
                ),
              }))}
            />
          </Card>

          {/* 发货操作区（待发货时在右侧也显示快捷入口） */}
          {showShipAction && (
            <Card className="detail-card ship-form-card" title="发货操作">
              <Form form={shipForm} layout="vertical">
                <Form.Item name="company" label="快递公司" rules={[{ required: true, message: '请选择快递公司' }]}>
                  <Select placeholder="请选择快递公司">{carriers.map(c => (<Select.Option key={c.id} value={c.name}>{c.name}</Select.Option>))}<Select.Option value="自配送">自配送</Select.Option></Select>
                </Form.Item>
                <Form.Item name="trackingNo" label="快递单号" rules={[{ required: false }]} extra="自配送时可不填">
                  <Input placeholder="快递单号" />
                </Form.Item>
                <Button type="primary" icon={<SendOutlined />} loading={shipLoading} onClick={handleShip} block>
                  确认发货
                </Button>
              </Form>
            </Card>
          )}
        </div>
      </div>

      {/* 发货弹窗 */}
      <Modal
        title="确认发货"
        open={shipModal}
        onOk={handleShip}
        onCancel={() => { setShipModal(false); shipForm.resetFields(); }}
        confirmLoading={shipLoading}
      >
        <Form form={shipForm} layout="vertical">
          <Form.Item name="company" label="快递公司" rules={[{ required: true, message: '请选择快递公司' }]}>
            <Select placeholder="请选择快递公司">{carriers.map(c => (<Select.Option key={c.id} value={c.name}>{c.name}</Select.Option>))}<Select.Option value="自配送">自配送</Select.Option></Select>
          </Form.Item>
          <Form.Item name="trackingNo" label="快递单号" rules={[{ required: false }]} extra="自配送时可不填">
            <Input placeholder="快递单号" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 驳回/拒绝理由弹窗 */}
      <Modal
        title={rejectModal === 'voucher' ? '驳回转账凭证' : '拒绝退款'}
        open={!!rejectModal}
        onOk={() => {
          if (rejectModal === 'voucher') handleVerifyPayment('reject');
          else handleRefundAction('reject');
        }}
        onCancel={() => { setRejectModal(null); setRejectRemark(''); }}
        confirmLoading={actionLoading}
        okText="确认"
        okButtonProps={{ danger: true }}
      >
        <Input.TextArea
          rows={3}
          placeholder={rejectModal === 'voucher' ? '请输入驳回理由（如金额不符、凭证模糊等）' : '请输入拒绝退款的理由'}
          value={rejectRemark}
          onChange={(e) => setRejectRemark(e.target.value)}
        />
      </Modal>
    </div>
  );
};

export default OrderDetail;
