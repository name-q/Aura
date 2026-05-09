import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { Button } from '../../components/ui/Button';
import { useCartStore } from '../../stores/cart';

const CheckoutPage: React.FC = () => {
  const { items, totalPrice } = useCartStore();
  const [paymentMethod, setPaymentMethod] = useState('balance');

  // 防御性处理：确保 items 是数组
  const safeItems = Array.isArray(items) ? items : [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: submit order
  };

  return (
    <main className="flex-grow max-w-[1280px] mx-auto px-6 w-full py-stack-lg">
      <div className="mb-stack-md">
        <h1 className="font-h1 text-h1 text-primary">订单结算</h1>
      </div>

      <form className="flex flex-col lg:flex-row gap-gutter" onSubmit={handleSubmit}>
        {/* Left: Details */}
        <div className="lg:w-2/3 flex flex-col gap-6">
          {/* Shipping Address */}
          <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-h3 text-h3 text-primary">收货地址</h3>
              <button type="button" className="font-label-sm text-label-sm text-primary hover:underline">
                更换地址
              </button>
            </div>
            <div className="flex items-start gap-3">
              <Icon name="location_on" size={20} className="text-on-surface-variant mt-0.5" />
              <div>
                <p className="font-label-sm text-label-sm text-primary mb-1">
                  陈伟 <span className="text-on-surface-variant ml-2">138 0000 0000</span>
                </p>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  上海市浦东新区张江高科技园区博云路2号
                </p>
              </div>
            </div>
          </section>

          {/* Order Items */}
          <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
            <h3 className="font-h3 text-h3 text-primary mb-4">商品清单</h3>
            <div className="flex flex-col gap-4">
              {safeItems.map((item) => (
                <div key={item.id} className="flex items-center gap-4 py-3 border-b border-surface-variant last:border-b-0">
                  <div className="w-16 h-16 bg-surface-container-low rounded flex-shrink-0">
                    <img src={item.image || ''} alt={item.name || ''} className="w-full h-full object-cover mix-blend-multiply p-1" />
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-label-sm text-label-sm text-primary">{item.name || ''}</h4>
                    <p className="font-caption text-caption text-on-surface-variant">x{item.quantity || 1}</p>
                  </div>
                  <span className="font-body-md text-body-md text-primary font-medium">
                    ¥ {((item.price ?? 0) * (item.quantity || 1)).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Payment Method */}
          <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
            <h3 className="font-h3 text-h3 text-primary mb-4">支付方式</h3>
            <div className="flex flex-col gap-3">
              {[
                { key: 'balance', label: '账户余额', desc: '可用余额 ¥12,580.00' },
                { key: 'bank', label: '企业网银', desc: '对公转账' },
                { key: 'alipay', label: '支付宝', desc: '企业支付宝' },
              ].map((method) => (
                <label
                  key={method.key}
                  className={`flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-colors ${
                    paymentMethod === method.key
                      ? 'border-primary bg-surface'
                      : 'border-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={method.key}
                    checked={paymentMethod === method.key}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4 text-primary focus:ring-primary"
                  />
                  <div>
                    <p className="font-label-sm text-label-sm text-primary">{method.label}</p>
                    <p className="font-caption text-caption text-on-surface-variant">{method.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Summary */}
        <div className="lg:w-1/3">
          <div className="bg-surface-container-lowest border border-surface-variant rounded-lg p-6 sticky top-24">
            <h3 className="font-h3 text-h3 text-primary mb-6">订单摘要</h3>
            <div className="flex flex-col gap-3 mb-6 pb-6 border-b border-surface-variant">
              <div className="flex justify-between">
                <span className="font-body-md text-body-md text-on-surface-variant">商品总额</span>
                <span className="font-body-md text-body-md text-primary">
                  ¥ {totalPrice().toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-body-md text-body-md text-on-surface-variant">运费</span>
                <span className="font-body-md text-body-md text-primary">免运费</span>
              </div>
            </div>
            <div className="flex justify-between mb-6">
              <span className="font-label-sm text-label-sm text-primary font-medium">应付总额</span>
              <span className="font-h3 text-h3 text-primary">
                ¥ {totalPrice().toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <Button variant="primary" size="lg" className="w-full" type="submit">
              提交订单
            </Button>
            <p className="font-caption text-caption text-on-surface-variant text-center mt-4">
              提交订单即表示同意{' '}
              <Link to="/terms" className="text-primary hover:underline">采购协议</Link>
            </p>
          </div>
        </div>
      </form>
    </main>
  );
};

export default CheckoutPage;
