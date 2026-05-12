import React, { useState, useEffect, useMemo } from 'react';
import { parseAmount, yuanToCent } from '../../../../utils/money';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../../../components/ui/Icon';
import { Input } from '../../../../components/ui/Input';
import { Button } from '../../../../components/ui/Button';
import { Card } from '../../../../components/ui/Card';
import { toast } from '../../../../components/ui/Toast';
import { invoiceService, AvailableOrder, CreateInvoiceData } from '../../../../services/invoice';
import { profileService } from '../../../../services/profile';

const typeLabels: Record<string, string> = {
  NORMAL: '增值税普通发票',
  SPECIAL: '增值税专用发票',
};

const InvoiceApplyPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedOrderIds = searchParams.get('orderIds')?.split(',').filter(Boolean) || [];

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [availableOrders, setAvailableOrders] = useState<AvailableOrder[]>([]);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>(preselectedOrderIds);

  // Form fields
  const [invoiceType, setInvoiceType] = useState<'NORMAL' | 'SPECIAL'>('NORMAL');
  const [title, setTitle] = useState('');
  const [taxNo, setTaxNo] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [companyAddr, setCompanyAddr] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [userRemark, setUserRemark] = useState('');

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const [orders, profile] = await Promise.all([
          invoiceService.getAvailableOrders(),
          profileService.getProfile(),
        ]);
        setAvailableOrders(orders);

        // 自动填充企业信息
        if (profile?.enterprise) {
          setTitle(profile.enterprise.name);
        }
      } catch (e: any) {
        toast.error(e?.message || '加载数据失败');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  // 计算选中订单的明细
  const selectedOrders = useMemo(() => {
    return availableOrders.filter((o) => selectedOrderIds.includes(o.id));
  }, [availableOrders, selectedOrderIds]);

  // 计算合计金额和税额（以分为单位避免浮点误差）
  const { totalAmount, totalTaxAmount } = useMemo(() => {
    let amountCent = 0;
    let taxCent = 0;
    for (const order of selectedOrders) {
      amountCent += yuanToCent(order.totalAmount);
      for (const item of order.items) {
        const itemTotalCent = yuanToCent(item.price) * item.quantity;
        const itemTaxCent = Math.round((itemTotalCent * item.taxRate) / (100 + item.taxRate));
        taxCent += itemTaxCent;
      }
    }
    return { totalAmount: amountCent / 100, totalTaxAmount: taxCent / 100 };
  }, [selectedOrders]);

  const toggleOrder = (orderId: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const handleSubmit = async () => {
    if (selectedOrderIds.length === 0) {
      toast.error('请选择要开票的订单');
      return;
    }
    if (!title.trim()) {
      toast.error('请输入发票抬头');
      return;
    }
    if (invoiceType === 'SPECIAL') {
      if (!bankName.trim() || !bankAccount.trim() || !companyAddr.trim() || !companyPhone.trim()) {
        toast.error('专用发票需填写完整的开户信息');
        return;
      }
    }

    setSubmitting(true);
    try {
      const data: CreateInvoiceData = {
        orderIds: selectedOrderIds,
        type: invoiceType,
        title: title.trim(),
        taxNo: taxNo.trim() || undefined,
        userRemark: userRemark.trim() || undefined,
      };
      if (invoiceType === 'SPECIAL') {
        data.bankName = bankName.trim();
        data.bankAccount = bankAccount.trim();
        data.companyAddr = companyAddr.trim();
        data.companyPhone = companyPhone.trim();
      }

      await invoiceService.createInvoice(data);
      toast.success('开票申请已提交');
      navigate('/account/invoice');
    } catch (e: any) {
      toast.error(e?.message || '申请失败');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/account/invoice')}
          className="p-2 hover:bg-surface-container-low rounded-full transition-colors"
        >
          <Icon name="arrow_back" size={20} />
        </button>
        <h2 className="font-h3 text-h3 text-primary">申请开票</h2>
      </div>

      {/* Invoice Type Selection */}
      <Card>
        <h3 className="font-label-sm text-label-sm text-primary mb-4">发票类型</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          {(['NORMAL', 'SPECIAL'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setInvoiceType(type)}
              className={`flex-1 p-4 rounded-lg border-2 transition-all text-left ${
                invoiceType === type
                  ? 'border-primary bg-primary/5'
                  : 'border-outline-variant/30 hover:border-primary/30'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    invoiceType === type ? 'border-primary' : 'border-outline-variant'
                  }`}
                >
                  {invoiceType === type && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                </div>
                <div>
                  <p className="font-label-sm text-label-sm text-primary">{typeLabels[type]}</p>
                  <p className="font-caption text-caption text-on-surface-variant mt-0.5">
                    {type === 'NORMAL' ? '适用于一般报销' : '适用于进项抵扣'}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* Invoice Info */}
      <Card>
        <h3 className="font-label-sm text-label-sm text-primary mb-4">开票信息</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="发票抬头"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="请输入发票抬头"
          />
          <Input
            label="税号"
            value={taxNo}
            onChange={(e) => setTaxNo(e.target.value)}
            placeholder="请输入纳税人识别号"
          />
          {invoiceType === 'SPECIAL' && (
            <>
              <Input
                label="开户银行"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="请输入开户银行"
              />
              <Input
                label="银行账号"
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                placeholder="请输入银行账号"
              />
              <Input
                label="公司地址"
                value={companyAddr}
                onChange={(e) => setCompanyAddr(e.target.value)}
                placeholder="请输入公司地址"
              />
              <Input
                label="公司电话"
                value={companyPhone}
                onChange={(e) => setCompanyPhone(e.target.value)}
                placeholder="请输入公司电话"
              />
            </>
          )}
        </div>
      </Card>

      {/* Order Selection */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-label-sm text-label-sm text-primary">选择订单</h3>
          <span className="font-caption text-caption text-on-surface-variant">
            已选 {selectedOrderIds.length} 个订单
          </span>
        </div>

        {availableOrders.length === 0 ? (
          <div className="text-center py-8">
            <Icon name="inbox" size={40} className="text-on-surface-variant/40 mx-auto mb-2" />
            <p className="font-body-md text-body-md text-on-surface-variant">暂无可开票的订单</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto">
            {availableOrders.map((order) => {
              const isSelected = selectedOrderIds.includes(order.id);
              return (
                <div
                  key={order.id}
                  onClick={() => toggleOrder(order.id)}
                  className={`p-4 rounded-lg border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/5'
                      : 'border-outline-variant/30 hover:border-primary/30'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Checkbox */}
                    <div
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                        isSelected ? 'border-primary bg-primary' : 'border-outline-variant'
                      }`}
                    >
                      {isSelected && <Icon name="check" size={14} className="text-on-primary" />}
                    </div>

                    {/* Order Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-label-sm text-label-sm text-primary">
                          {order.orderNo}
                        </span>
                        <span className="font-label-sm text-label-sm text-primary">
                          ¥{parseAmount(order.totalAmount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {order.items.slice(0, 3).map((item, idx) => (
                          <span
                            key={idx}
                            className="font-caption text-caption text-on-surface-variant bg-surface-container-low px-2 py-0.5 rounded"
                          >
                            {item.productName} ×{item.quantity}
                          </span>
                        ))}
                        {order.items.length > 3 && (
                          <span className="font-caption text-caption text-on-surface-variant">
                            等{order.items.length}件商品
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Order Items Detail (selected) */}
      {selectedOrders.length > 0 && (
        <Card>
          <h3 className="font-label-sm text-label-sm text-primary mb-4">开票明细</h3>
          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full text-left min-w-[600px]">
              <thead>
                <tr className="border-b border-surface-variant">
                  <th className="font-caption text-caption text-on-surface-variant pb-3 pr-4">商品名称</th>
                  <th className="font-caption text-caption text-on-surface-variant pb-3 pr-4 text-right">数量</th>
                  <th className="font-caption text-caption text-on-surface-variant pb-3 pr-4 text-right">单价</th>
                  <th className="font-caption text-caption text-on-surface-variant pb-3 pr-4 text-right">税率</th>
                  <th className="font-caption text-caption text-on-surface-variant pb-3 text-right">税额</th>
                </tr>
              </thead>
              <tbody>
                {selectedOrders.map((order) =>
                  order.items.map((item, idx) => {
                    const itemTotal = parseAmount(item.price) * item.quantity;
                    const itemTax = (itemTotal * item.taxRate) / (100 + item.taxRate);
                    return (
                      <tr key={`${order.id}-${idx}`} className="border-b border-surface-variant/50">
                        <td className="py-3 pr-4">
                          <p className="font-body-md text-body-md text-primary">{item.productName}</p>
                          {item.specsSnapshot && Object.keys(item.specsSnapshot).length > 0 && (
                            <p className="font-caption text-caption text-on-surface-variant">
                              {Object.values(item.specsSnapshot).join(' / ')}
                            </p>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-right font-body-md text-body-md">{item.quantity}</td>
                        <td className="py-3 pr-4 text-right font-body-md text-body-md">¥{parseAmount(item.price).toFixed(2)}</td>
                        <td className="py-3 pr-4 text-right font-body-md text-body-md">{item.taxRate}%</td>
                        <td className="py-3 text-right font-body-md text-body-md">¥{itemTax.toFixed(2)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Remark */}
      <Card>
        <h3 className="font-label-sm text-label-sm text-primary mb-4">备注</h3>
        <textarea
          value={userRemark}
          onChange={(e) => setUserRemark(e.target.value)}
          placeholder="选填，如有特殊要求请在此说明"
          className="w-full h-24 px-4 py-3 border border-outline-variant rounded-lg bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none font-body-md text-body-md"
        />
      </Card>

      {/* Summary & Submit */}
      <Card className="sticky bottom-0 z-10 shadow-lg border-t-2 border-primary/10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <span className="font-caption text-caption text-on-surface-variant block">合计金额</span>
              <span className="font-h3 text-h3 text-primary">
                ¥{totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div>
              <span className="font-caption text-caption text-on-surface-variant block">合计税额</span>
              <span className="font-h3 text-h3 text-on-surface-variant">
                ¥{totalTaxAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <Button variant="outline" onClick={() => navigate('/account/invoice')} className="flex-1 sm:flex-none">
              取消
            </Button>
            <Button
              onClick={handleSubmit}
              loading={submitting}
              disabled={selectedOrderIds.length === 0}
              className="flex-1 sm:flex-none"
            >
              提交申请
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default InvoiceApplyPage;
