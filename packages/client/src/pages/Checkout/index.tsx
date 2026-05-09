import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { RegionPicker } from '../../components/RegionPicker';
import type { RegionValue, RegionNames } from '../../components/RegionPicker';
import { useCartStore } from '../../stores/cart';
import api from '../../services/api';

interface Address {
  id: string;
  name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  detail: string;
  provinceCode?: string;
  cityCode?: string;
  districtCode?: string;
  isDefault: boolean;
}

interface AddressFormData {
  name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  detail: string;
  provinceCode: string;
  cityCode: string;
  districtCode: string;
  isDefault: boolean;
}

const emptyForm: AddressFormData = {
  name: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  detail: '',
  provinceCode: '',
  cityCode: '',
  districtCode: '',
  isDefault: false,
};

const CheckoutPage: React.FC = () => {
  const { items, totalPrice } = useCartStore();
  const [paymentMethod, setPaymentMethod] = useState('balance');

  // 地址相关状态
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [addressListOpen, setAddressListOpen] = useState(false);
  const [addAddressOpen, setAddAddressOpen] = useState(false);
  const [formData, setFormData] = useState<AddressFormData>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // 防御性处理：确保 items 是数组
  const safeItems = Array.isArray(items) ? items : [];

  const fetchAddresses = async () => {
    try {
      const res = await api.get('/client/addresses');
      const list: Address[] = Array.isArray(res) ? res : [];
      setAddresses(list);
      // 默认选中默认地址或第一个
      if (!selectedAddress && list.length > 0) {
        const defaultAddr = list.find((a) => a.isDefault) || list[0];
        setSelectedAddress(defaultAddr);
      }
    } catch {
      // 静默处理
    }
  };

  useEffect(() => {
    fetchAddresses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectAddress = (addr: Address) => {
    setSelectedAddress(addr);
    setAddressListOpen(false);
  };

  const handleRegionChange = (codes: RegionValue, names: RegionNames) => {
    setFormData((prev) => ({
      ...prev,
      provinceCode: codes.provinceCode,
      cityCode: codes.cityCode,
      districtCode: codes.districtCode,
      province: names.province,
      city: names.city,
      district: names.district,
    }));
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formData.name.trim()) {
      setFormError('请输入收货人姓名');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(formData.phone)) {
      setFormError('请输入正确的手机号');
      return;
    }
    if (!formData.provinceCode || !formData.cityCode || !formData.districtCode) {
      setFormError('请选择完整的省市区');
      return;
    }
    if (!formData.detail.trim()) {
      setFormError('请输入详细地址');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        phone: formData.phone,
        provinceCode: formData.provinceCode,
        cityCode: formData.cityCode,
        districtCode: formData.districtCode,
        detail: formData.detail.trim(),
        isDefault: formData.isDefault,
      };

      const newAddr = await api.post<unknown, Address>('/client/addresses', payload);
      setAddAddressOpen(false);
      setFormData(emptyForm);
      await fetchAddresses();
      // 选中新添加的地址
      if (newAddr && typeof newAddr === 'object' && 'id' in (newAddr as object)) {
        setSelectedAddress(newAddr as Address);
      }
    } catch (err: any) {
      setFormError(err?.message || '添加失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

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
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFormData(emptyForm);
                    setFormError('');
                    setAddAddressOpen(true);
                  }}
                  className="font-label-sm text-label-sm text-primary hover:underline"
                >
                  新增地址
                </button>
                {addresses.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setAddressListOpen(true)}
                    className="font-label-sm text-label-sm text-primary hover:underline"
                  >
                    更换地址
                  </button>
                )}
              </div>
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
                    {selectedAddress.province} {selectedAddress.city} {selectedAddress.district}{' '}
                    {selectedAddress.detail}
                  </p>
                </div>
              </div>
            ) : (
              <p className="font-body-md text-body-md text-on-surface-variant">
                暂无收货地址，请
                <button
                  type="button"
                  onClick={() => {
                    setFormData(emptyForm);
                    setFormError('');
                    setAddAddressOpen(true);
                  }}
                  className="text-primary hover:underline ml-1"
                >
                  添加地址
                </button>
              </p>
            )}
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

      {/* 地址列表弹窗 */}
      <Modal
        open={addressListOpen}
        onClose={() => setAddressListOpen(false)}
        title="选择收货地址"
        width="max-w-lg"
      >
        <div className="flex flex-col gap-3">
          {addresses.map((addr) => (
            <button
              key={addr.id}
              type="button"
              onClick={() => handleSelectAddress(addr)}
              className={`text-left p-4 rounded-lg border transition-colors ${
                selectedAddress?.id === addr.id
                  ? 'border-primary bg-surface'
                  : 'border-surface-variant hover:bg-surface-container-low'
              }`}
            >
              <p className="font-label-sm text-label-sm text-primary mb-1">
                {addr.name}
                <span className="text-on-surface-variant ml-2">{addr.phone}</span>
                {addr.isDefault && (
                  <span className="font-caption text-caption bg-primary text-on-primary px-2 py-0.5 rounded ml-2">
                    默认
                  </span>
                )}
              </p>
              <p className="font-body-md text-body-md text-on-surface-variant">
                {addr.province} {addr.city} {addr.district} {addr.detail}
              </p>
            </button>
          ))}
        </div>
      </Modal>

      {/* 新增地址弹窗 */}
      <Modal
        open={addAddressOpen}
        onClose={() => setAddAddressOpen(false)}
        title="新增收货地址"
        width="max-w-xl"
      >
        <form onSubmit={handleAddAddress} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="收货人"
              placeholder="请输入姓名"
              value={formData.name}
              onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              label="手机号"
              placeholder="请输入手机号"
              value={formData.phone}
              onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-sm text-label-sm text-on-surface">所在地区</label>
            <RegionPicker
              value={{
                provinceCode: formData.provinceCode,
                cityCode: formData.cityCode,
                districtCode: formData.districtCode,
              }}
              onChange={handleRegionChange}
            />
          </div>

          <Input
            label="详细地址"
            placeholder="街道、门牌号等"
            value={formData.detail}
            onChange={(e) => setFormData((p) => ({ ...p, detail: e.target.value }))}
          />

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isDefault}
              onChange={(e) => setFormData((p) => ({ ...p, isDefault: e.target.checked }))}
              className="w-4 h-4 text-primary rounded focus:ring-primary"
            />
            <span className="font-label-sm text-label-sm text-on-surface">设为默认地址</span>
          </label>

          {formError && (
            <p className="font-caption text-caption text-error">{formError}</p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setAddAddressOpen(false)}>
              取消
            </Button>
            <Button variant="primary" type="submit" loading={submitting}>
              添加
            </Button>
          </div>
        </form>
      </Modal>
    </main>
  );
};

export default CheckoutPage;
