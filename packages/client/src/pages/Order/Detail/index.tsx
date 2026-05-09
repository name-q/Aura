import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Tag, Steps, Modal, Form, Input, Upload, message, Timeline } from 'antd';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CarOutlined,
  InboxOutlined,
  FileTextOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import type { Order } from '@/types';
import './index.less';

const mockOrder: Order = {
  id: 'order-1',
  orderNo: 'ORD20240315001',
  status: 'shipped',
  items: [
    {
      id: '1',
      productId: 'product-1',
      skuId: 'sku-1',
      name: '极简主义羊绒大衣',
      image: 'https://picsum.photos/seed/1/200/200',
      specs: { 颜色: '黑色', 尺码: 'M' },
      price: 1299,
      quantity: 1,
    },
    {
      id: '2',
      productId: 'product-2',
      skuId: 'sku-2',
      name: '经典白色衬衫',
      image: 'https://picsum.photos/seed/2/200/200',
      specs: { 颜色: '白色', 尺码: 'L' },
      price: 599,
      quantity: 2,
    },
  ],
  totalAmount: 2497,
  payAmount: 2497,
  freight: 0,
  address: {
    id: '1',
    name: '张三',
    phone: '138****8888',
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    detail: '科技园南区A栋1001室',
    isDefault: true,
  },
  payMethod: '余额支付',
  createdAt: '2024-03-15 10:30:00',
  paidAt: '2024-03-15 10:31:00',
  shippedAt: '2024-03-16 09:00:00',
  logistics: {
    company: '顺丰速运',
    trackingNo: 'SF1234567890',
    tracks: [
      { time: '2024-03-17 14:30', content: '快件已到达深圳南山营业部' },
      { time: '2024-03-17 08:00', content: '快件已从广州转运中心发出' },
      { time: '2024-03-16 18:00', content: '快件已到达广州转运中心' },
      { time: '2024-03-16 09:00', content: '快件已揽收' },
    ],
  },
};

const statusSteps = [
  { key: 'created', title: '提交订单', icon: <FileTextOutlined /> },
  { key: 'paid', title: '支付成功', icon: <CheckCircleOutlined /> },
  { key: 'shipped', title: '已发货', icon: <CarOutlined /> },
  { key: 'delivered', title: '已收货', icon: <InboxOutlined /> },
];

const getStepIndex = (status: string) => {
  switch (status) {
    case 'pending': return 0;
    case 'paid': return 1;
    case 'shipped': return 2;
    case 'delivered':
    case 'completed': return 3;
    default: return 0;
  }
};

const OrderDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [refundForm] = Form.useForm();
  const [invoiceForm] = Form.useForm();

  const order = mockOrder;
  const currentStep = getStepIndex(order.status);

  const statusMap: Record<string, { label: string; color: string }> = {
    pending: { label: '待付款', color: 'orange' },
    paid: { label: '待发货', color: 'blue' },
    shipped: { label: '已发货', color: 'cyan' },
    delivered: { label: '待收货', color: 'green' },
    completed: { label: '已完成', color: 'default' },
    cancelled: { label: '已取消', color: 'default' },
    refunding: { label: '退款中', color: 'orange' },
    refunded: { label: '已退款', color: 'default' },
  };

  const handleRefundSubmit = (values: Record<string, unknown>) => {
    message.success('退款申请已提交');
    setRefundModalOpen(false);
    refundForm.resetFields();
  };

  const handleInvoiceSubmit = (values: Record<string, unknown>) => {
    message.success('开票申请已提交');
    setInvoiceModalOpen(false);
    invoiceForm.resetFields();
  };

  return (
    <div className="order-detail-page">
      <div className="order-detail-container">
        <div className="detail-header">
          <button className="back-btn" onClick={() => navigate(-1)}>
            <ArrowLeftOutlined />
          </button>
          <div className="detail-header-info">
            <h1 className="detail-title">订单详情</h1>
            <span className="detail-order-no">订单号：{order.orderNo}</span>
          </div>
          <Tag color={statusMap[order.status]?.color} className="status-tag">
            {statusMap[order.status]?.label}
          </Tag>
        </div>

        {/* Order Status Timeline */}
        <div className="detail-section">
          <Steps
            current={currentStep}
            items={statusSteps.map((step, index) => ({
              title: step.title,
              icon: step.icon,
              status: index < currentStep ? 'finish' : index === currentStep ? 'process' : 'wait',
            }))}
            className="order-steps"
          />
        </div>

        {/* Logistics Info */}
        {order.logistics && (
          <div className="detail-section">
            <h3 className="section-title">物流信息</h3>
            <div className="logistics-card">
              <div className="logistics-header">
                <span className="logistics-company">{order.logistics.company}</span>
                <span className="logistics-no">运单号：{order.logistics.trackingNo}</span>
              </div>
              <Timeline
                className="logistics-timeline"
                items={order.logistics.tracks.map((track, index) => ({
                  color: index === 0 ? 'green' : 'gray',
                  children: (
                    <div className="track-item">
                      <span className="track-content">{track.content}</span>
                      <span className="track-time">{track.time}</span>
                    </div>
                  ),
                }))}
              />
            </div>
          </div>
        )}

        {/* Products */}
        <div className="detail-section">
          <h3 className="section-title">商品信息</h3>
          <div className="detail-products">
            {order.items.map((item) => (
              <div key={item.id} className="detail-product-item">
                <img src={item.image} alt={item.name} className="product-image" />
                <div className="product-info">
                  <h4 className="product-name">{item.name}</h4>
                  <p className="product-specs">
                    {Object.entries(item.specs).map(([k, v]) => `${k}: ${v}`).join(' / ')}
                  </p>
                </div>
                <div className="product-price-col">
                  <span className="product-price">¥{item.price.toFixed(2)}</span>
                  <span className="product-qty">×{item.quantity}</span>
                </div>
                <div className="product-subtotal">
                  ¥{(item.price * item.quantity).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Address */}
        <div className="detail-section">
          <h3 className="section-title">收货信息</h3>
          <div className="address-info-card">
            <p><strong>{order.address.name}</strong> {order.address.phone}</p>
            <p>{order.address.province}{order.address.city}{order.address.district}{order.address.detail}</p>
          </div>
        </div>

        {/* Payment Summary */}
        <div className="detail-section">
          <h3 className="section-title">支付信息</h3>
          <div className="payment-summary">
            <div className="payment-row">
              <span>商品总价</span>
              <span>¥{order.totalAmount.toFixed(2)}</span>
            </div>
            <div className="payment-row">
              <span>运费</span>
              <span>{order.freight === 0 ? '免运费' : `¥${order.freight.toFixed(2)}`}</span>
            </div>
            <div className="payment-row">
              <span>支付方式</span>
              <span>{order.payMethod}</span>
            </div>
            <div className="payment-row total">
              <span>实付金额</span>
              <span className="pay-amount">¥{order.payAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="detail-actions">
          <Button onClick={() => setInvoiceModalOpen(true)}>
            申请开票
          </Button>
          <Button danger onClick={() => setRefundModalOpen(true)}>
            申请退款
          </Button>
        </div>
      </div>

      {/* Refund Modal */}
      <Modal
        title="申请退款"
        open={refundModalOpen}
        onCancel={() => setRefundModalOpen(false)}
        footer={null}
        width={520}
      >
        <Form form={refundForm} layout="vertical" onFinish={handleRefundSubmit} className="refund-form">
          <Form.Item
            label="退款原因"
            name="reason"
            rules={[{ required: true, message: '请选择退款原因' }]}
          >
            <Input.TextArea placeholder="请描述退款原因" rows={3} />
          </Form.Item>
          <Form.Item label="补充说明" name="description">
            <Input.TextArea placeholder="选填，补充说明" rows={2} />
          </Form.Item>
          <Form.Item label="上传凭证" name="images">
            <Upload listType="picture-card" maxCount={3} beforeUpload={() => false}>
              <div>
                <UploadOutlined />
                <div style={{ marginTop: 8 }}>上传</div>
              </div>
            </Upload>
          </Form.Item>
          <div className="modal-actions">
            <Button onClick={() => setRefundModalOpen(false)}>取消</Button>
            <Button type="primary" htmlType="submit">提交申请</Button>
          </div>
        </Form>
      </Modal>

      {/* Invoice Modal */}
      <Modal
        title="申请开票"
        open={invoiceModalOpen}
        onCancel={() => setInvoiceModalOpen(false)}
        footer={null}
        width={520}
      >
        <Form form={invoiceForm} layout="vertical" onFinish={handleInvoiceSubmit}>
          <Form.Item
            label="发票类型"
            name="type"
            rules={[{ required: true, message: '请选择发票类型' }]}
            initialValue="company"
          >
            <Input.Group compact>
              <Button type="primary">企业</Button>
              <Button>个人</Button>
            </Input.Group>
          </Form.Item>
          <Form.Item
            label="发票抬头"
            name="title"
            rules={[{ required: true, message: '请输入发票抬头' }]}
          >
            <Input placeholder="请输入发票抬头" />
          </Form.Item>
          <Form.Item
            label="税号"
            name="taxNo"
            rules={[{ required: true, message: '请输入税号' }]}
          >
            <Input placeholder="请输入纳税人识别号" />
          </Form.Item>
          <div className="modal-actions">
            <Button onClick={() => setInvoiceModalOpen(false)}>取消</Button>
            <Button type="primary" htmlType="submit">提交申请</Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default OrderDetailPage;
