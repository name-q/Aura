import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Radio, Input, message, Modal } from 'antd';
import {
  EnvironmentOutlined,
  PlusOutlined,
  RightOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { useCartStore } from '@/stores/cart';
import type { Address } from '@/types';
import './index.less';

const mockAddresses: Address[] = [
  {
    id: '1',
    name: '张三',
    phone: '138****8888',
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    detail: '科技园南区A栋1001室',
    isDefault: true,
    tag: '公司',
  },
  {
    id: '2',
    name: '张三',
    phone: '138****8888',
    province: '广东省',
    city: '深圳市',
    district: '福田区',
    detail: '华强北路1号赛格大厦',
    isDefault: false,
    tag: '家',
  },
];

const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { checkedItems, totalPrice, clearCart } = useCartStore();
  const items = checkedItems();

  const [selectedAddress, setSelectedAddress] = useState<Address>(mockAddresses[0]);
  const [showAddressList, setShowAddressList] = useState(false);
  const [payMethod, setPayMethod] = useState('balance');
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const freight = 0;
  const total = totalPrice() + freight;

  const handleSubmit = async () => {
    setSubmitting(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setSubmitting(false);
    message.success('订单提交成功');
    clearCart();
    navigate('/order/detail/ORD20240001');
  };

  if (items.length === 0) {
    navigate('/cart');
    return null;
  }

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        <h1 className="checkout-title">订单结算</h1>

        <div className="checkout-content">
          <div className="checkout-main">
            {/* Address Section */}
            <section className="checkout-section">
              <h2 className="section-title">
                <EnvironmentOutlined /> 收货地址
              </h2>
              <div
                className="address-card selected"
                onClick={() => setShowAddressList(true)}
              >
                <div className="address-info">
                  <div className="address-top">
                    <span className="address-name">{selectedAddress.name}</span>
                    <span className="address-phone">{selectedAddress.phone}</span>
                    {selectedAddress.tag && (
                      <span className="address-tag">{selectedAddress.tag}</span>
                    )}
                    {selectedAddress.isDefault && (
                      <span className="address-default">默认</span>
                    )}
                  </div>
                  <p className="address-detail">
                    {selectedAddress.province}
                    {selectedAddress.city}
                    {selectedAddress.district}
                    {selectedAddress.detail}
                  </p>
                </div>
                <RightOutlined className="address-arrow" />
              </div>
            </section>

            {/* Products Section */}
            <section className="checkout-section">
              <h2 className="section-title">商品清单</h2>
              <div className="checkout-products">
                {items.map((item) => (
                  <div key={item.id} className="checkout-product-item">
                    <img src={item.image} alt={item.name} className="product-image" />
                    <div className="product-info">
                      <h4 className="product-name">{item.name}</h4>
                      <p className="product-specs">
                        {Object.entries(item.specs).map(([k, v]) => `${k}: ${v}`).join(' / ')}
                      </p>
                    </div>
                    <div className="product-price-info">
                      <span className="product-price">¥{item.price.toFixed(2)}</span>
                      <span className="product-quantity">×{item.quantity}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Payment Method */}
            <section className="checkout-section">
              <h2 className="section-title">
                <WalletOutlined /> 支付方式
              </h2>
              <Radio.Group
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="pay-methods"
              >
                <Radio.Button value="balance" className="pay-method-item">
                  <div className="pay-method-content">
                    <span className="pay-method-name">余额支付</span>
                    <span className="pay-method-desc">可用余额 ¥12,580.00</span>
                  </div>
                </Radio.Button>
              </Radio.Group>
            </section>

            {/* Remark */}
            <section className="checkout-section">
              <h2 className="section-title">订单备注</h2>
              <Input.TextArea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="选填，请输入订单备注信息"
                rows={3}
                maxLength={200}
                showCount
              />
            </section>
          </div>

          {/* Order Summary */}
          <div className="checkout-summary">
            <div className="checkout-summary-card">
              <h3 className="summary-title">订单摘要</h3>
              <div className="summary-row">
                <span>商品总价</span>
                <span>¥{totalPrice().toFixed(2)}</span>
              </div>
              <div className="summary-row">
                <span>运费</span>
                <span className="free-text">免运费</span>
              </div>
              <div className="summary-divider" />
              <div className="summary-total">
                <span>应付总额</span>
                <span className="total-amount">¥{total.toFixed(2)}</span>
              </div>
              <Button
                type="primary"
                block
                size="large"
                className="submit-order-btn"
                loading={submitting}
                onClick={handleSubmit}
              >
                提交订单
              </Button>
              <p className="submit-hint">提交订单即表示同意相关服务条款</p>
            </div>
          </div>
        </div>
      </div>

      {/* Address Selection Modal */}
      <Modal
        title="选择收货地址"
        open={showAddressList}
        onCancel={() => setShowAddressList(false)}
        footer={null}
        width={560}
      >
        <div className="address-list-modal">
          {mockAddresses.map((addr) => (
            <div
              key={addr.id}
              className={`address-option ${addr.id === selectedAddress.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedAddress(addr);
                setShowAddressList(false);
              }}
            >
              <div className="address-option-info">
                <div className="address-option-top">
                  <span className="address-name">{addr.name}</span>
                  <span className="address-phone">{addr.phone}</span>
                  {addr.tag && <span className="address-tag">{addr.tag}</span>}
                </div>
                <p className="address-detail">
                  {addr.province}{addr.city}{addr.district}{addr.detail}
                </p>
              </div>
            </div>
          ))}
          <Button
            type="dashed"
            block
            icon={<PlusOutlined />}
            className="add-address-btn"
          >
            新增收货地址
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default CheckoutPage;
