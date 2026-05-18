import React, { useState, useEffect } from 'react';
import { formatMoney } from '../../utils/money';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { Button } from '../../components/ui/Button';
import { toast } from '../../components/ui/Toast';
import { useCartStore } from '../../stores/cart';
import { useUserStore } from '../../stores/user';
import { addressService } from '../../services/address';
import { balanceService } from '../../services/balance';
import api from "../../services/api";
import { useConfigStore } from "../../stores/config";
import type { Address } from '../../types';

const CheckoutPage: React.FC = () => {
  const { items, checkedItems, totalPrice, fetchCart } = useCartStore();
  const isLoggedIn = useUserStore((s) => s.isLoggedIn);
  const { config, loaded: configLoaded, fetchConfig } = useConfigStore();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [showAddressPicker, setShowAddressPicker] = useState(false);
  const [balance, setBalance] = useState<string>('0');
  const [remark, setRemark] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('balance');

  // 获取结算所需数据
  useEffect(() => {
    const loadData = async () => {
      if (!isLoggedIn()) {
        navigate('/login', { replace: true });
        return;
      }
      setPageLoading(true);
      try {
        const [addrList, balanceInfo] = await Promise.all([
          addressService.getList(),
          balanceService.getBalance(),
        ]);
        setAddresses(addrList);
        // 默认选中 isDefault 的地址
        const defaultAddr = addrList.find((a) => a.isDefault) || addrList[0];
        if (defaultAddr) {
          setSelectedAddressId(defaultAddr.id);
        }
        if (balanceInfo) {
          setBalance(balanceInfo.balance);
        }
      } catch {
        // 静默处理
      } finally {
        setPageLoading(false);
      }
    };
    loadData();
  }, [isLoggedIn, navigate]);

  // 加载站点配置（运费等）
  useEffect(() => {
    if (!configLoaded) fetchConfig();
  }, [configLoaded, fetchConfig]);

  // 防御性处理
  const safeItems = Array.isArray(items) ? items : [];
  const orderItems = checkedItems().length > 0 ? checkedItems() : safeItems;
  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedAddressId) {
      toast.error('请选择收货地址');
      return;
    }
    if (orderItems.length === 0) {
      toast.error('请选择要结算的商品');
      return;
    }

    setLoading(true);
    try {
      const cartItemIds = orderItems.map((item) => item.id);
      const res: any = await api.post('/client/orders', {
        addressId: selectedAddressId,
        cartItemIds,
        remark: remark.trim() || undefined,
      });

      toast.success('订单提交成功');

      // 清空已结算的购物车项
      await fetchCart();

      // 跳转支付状态页
      const orderId = res?.id || res?.orderId;
      const orderNo = res?.orderNo;
      const totalAmount = res?.totalAmount;
      const params = new URLSearchParams();
      if (orderId) params.set('orderId', orderId);
      if (orderNo) params.set('orderNo', orderNo);
      if (totalAmount) params.set('amount', String(totalAmount));

      if (paymentMethod === 'balance') {
        params.set('paymentMethod', '账户余额');
        navigate(`/payment/success?${params.toString()}`, { replace: true });
      } else if (paymentMethod === 'bank') {
        params.set('paymentMethod', '企业网银');
        navigate(`/payment/pending?${params.toString()}`, { replace: true });
      } else {
        params.set('paymentMethod', paymentMethod === 'alipay' ? '支付宝' : paymentMethod);
        navigate(`/payment/success?${params.toString()}`, { replace: true });
      }
    } catch (err: any) {
      const message = err?.message || err?.msg || '提交订单失败，请重试';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };


  // 计算运费
  const subtotal = totalPrice();
  const shippingFee = config.shippingFreeThreshold > 0 && subtotal >= config.shippingFreeThreshold ? 0 : config.shippingFee;
  const orderTotal = subtotal + shippingFee;
  if (pageLoading) {
    return (
      <main className="flex-grow max-w-[1280px] mx-auto px-6 w-full py-stack-lg">
        <div className="flex justify-center items-center min-h-[40vh]">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </main>
    );
  }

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
              <button
                type="button"
                className="font-label-sm text-label-sm text-primary hover:underline"
                onClick={() => setShowAddressPicker(true)}
              >
                更换地址
              </button>
            </div>
            {selectedAddress ? (
              <div className="flex items-start gap-3">
                <Icon name="location_on" size={20} className="text-on-surface-variant mt-0.5" />
                <div>
                  <p className="font-label-sm text-label-sm text-primary mb-1">
                    {selectedAddress.name}{' '}
                    <span className="text-on-surface-variant ml-2">{selectedAddress.phone}</span>
                  </p>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    {selectedAddress.province}
                    {selectedAddress.city}
                    {selectedAddress.district}
                    {selectedAddress.detail}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-on-surface-variant font-body-md text-body-md">
                <p>暂无收货地址，请先添加</p>
                <Link to="/account/address" className="text-primary hover:underline mt-2 inline-block">
                  去添加地址
                </Link>
              </div>
            )}
          </section>

          {/* Order Items */}
          <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
            <h3 className="font-h3 text-h3 text-primary mb-4">商品清单</h3>
            <div className="flex flex-col gap-4">
              {orderItems.map((item) => (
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
                { key: 'balance', label: '账户余额', desc: `可用余额 ¥${formatMoney(balance, '')}` },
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

          {/* Remark */}
          <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
            <h3 className="font-h3 text-h3 text-primary mb-4">订单备注</h3>
            <textarea
              className="w-full border border-surface-variant rounded-lg p-3 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline-variant resize-none"
              rows={3}
              placeholder="选填，如有特殊要求请备注"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
            />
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
<span className="font-body-md text-body-md text-primary">{shippingFee === 0 ? "免运费" : `¥ ${shippingFee.toFixed(2)}`}</span>
              </div>
            </div>
            <div className="flex justify-between mb-6">
              <span className="font-label-sm text-label-sm text-primary font-medium">应付总额</span>
              <span className="font-h3 text-h3 text-primary">
                ¥ {orderTotal.toLocaleString("zh-CN", { minimumFractionDigits: 2 })}
              </span>
            </div>
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              type="submit"
              disabled={loading || !selectedAddressId || orderItems.length === 0}
            >
              {loading ? '提交中...' : '提交订单'}
            </Button>
            <p className="font-caption text-caption text-on-surface-variant text-center mt-4">
              提交订单即表示同意{' '}
              <Link to="/terms" className="text-primary hover:underline">采购协议</Link>
            </p>
          </div>
        </div>
      </form>

      {/* Address Picker Modal */}
      {showAddressPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-h3 text-h3 text-primary">选择收货地址</h3>
              <button
                type="button"
                onClick={() => setShowAddressPicker(false)}
                className="text-on-surface-variant hover:text-primary"
              >
                <Icon name="close" size={24} />
              </button>
            </div>
            <div className="flex flex-col gap-3">
              {addresses.map((addr) => (
                <button
                  key={addr.id}
                  type="button"
                  className={`text-left p-4 rounded-lg border transition-colors ${
                    selectedAddressId === addr.id
                      ? 'border-primary bg-surface'
                      : 'border-surface-variant hover:border-primary/50'
                  }`}
                  onClick={() => {
                    setSelectedAddressId(addr.id);
                    setShowAddressPicker(false);
                  }}
                >
                  <p className="font-label-sm text-label-sm text-primary mb-1">
                    {addr.name} <span className="text-on-surface-variant ml-2">{addr.phone}</span>
                    {addr.isDefault && (
                      <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">默认</span>
                    )}
                  </p>
                  <p className="font-caption text-caption text-on-surface-variant">
                    {addr.province}{addr.city}{addr.district}{addr.detail}
                  </p>
                </button>
              ))}
              {addresses.length === 0 && (
                <p className="text-center text-on-surface-variant font-body-md text-body-md py-8">
                  暂无收货地址
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default CheckoutPage;
