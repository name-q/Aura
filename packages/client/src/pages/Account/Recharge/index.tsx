import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { balanceService, type FinanceConfig } from '../../../services/balance';
import { toast } from '../../../components/ui/Toast';
import { formatMoney } from '../../../utils/money';

const RechargePage: React.FC = () => {
  const navigate = useNavigate();
  const [amount, setAmount] = useState('');
  const [proofImage, setProofImage] = useState('');
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [financeConfig, setFinanceConfig] = useState<FinanceConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);

  useEffect(() => {
    setConfigLoading(true);
    balanceService.getFinanceConfig()
      .then(setFinanceConfig)
      .catch(() => {})
      .finally(() => setConfigLoading(false));
  }, []);

  const handleCopy = useCallback((text: string, label: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success(`${label}已复制`);
    }).catch(() => {
      toast.error('复制失败');
    });
  }, []);

  const handleSubmit = async () => {
    const num = Number(amount);
    if (!num || num <= 0) {
      toast.error('请输入有效的充值金额');
      return;
    }
    setSubmitting(true);
    try {
      await balanceService.applyRecharge({ amount: num, proofImage: proofImage || undefined, remark: remark || undefined });
      toast.success('充值申请已提交，等待审核');
      navigate('/account/recharge-records');
    } catch (e: any) {
      toast.error(e?.message || '充值申请失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Header */}
      <section>
        <h1 className="font-h2 text-h2 text-primary mb-2">余额充值</h1>
        <p className="text-secondary font-body-md leading-relaxed">
          通过银行转账为您的 AURA MALL 钱包充值。资金通常在确认收据后的 1-2 个工作日内到账。
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        {/* Left Column: Bank Transfer Info */}
        <div className="lg:col-span-5 space-y-stack-md">
          {/* Bank Instructions Card */}
          <div className="bg-surface-container-lowest p-8 rounded-xl border border-surface-variant space-y-6">
            <div className="flex items-center gap-3">
              <Icon name="account_balance" size={24} className="text-primary" />
              <h2 className="font-h3 text-h3 text-primary">银行转账信息</h2>
            </div>

            {configLoading ? (
              <div className="py-8 text-center text-on-surface-variant">加载中...</div>
            ) : financeConfig ? (
              <div className="space-y-4">
                {/* 账户名称 */}
                <div>
                  <label className="text-on-surface-variant font-caption text-caption uppercase tracking-wider block mb-1">
                    账户名称
                  </label>
                  <div className="flex justify-between items-center">
                    <span className="font-body-lg text-body-lg text-primary font-semibold">
                      {financeConfig.bankAccountName}
                    </span>
                    <button
                      onClick={() => handleCopy(financeConfig.bankAccountName, '账户名称')}
                      className="text-outline hover:text-primary transition-colors p-1"
                      title="复制"
                    >
                      <Icon name="content_copy" size={18} />
                    </button>
                  </div>
                </div>

                <div className="h-px bg-surface-variant" />

                {/* 开户银行 */}
                <div>
                  <label className="text-on-surface-variant font-caption text-caption uppercase tracking-wider block mb-1">
                    开户银行
                  </label>
                  <div className="flex justify-between items-center">
                    <span className="font-body-lg text-body-lg text-primary font-semibold">
                      {financeConfig.bankName}
                    </span>
                    <button
                      onClick={() => handleCopy(financeConfig.bankName, '开户银行')}
                      className="text-outline hover:text-primary transition-colors p-1"
                      title="复制"
                    >
                      <Icon name="content_copy" size={18} />
                    </button>
                  </div>
                </div>

                <div className="h-px bg-surface-variant" />

                {/* 银行账号 */}
                <div>
                  <label className="text-on-surface-variant font-caption text-caption uppercase tracking-wider block mb-1">
                    银行账号
                  </label>
                  <div className="flex justify-between items-center">
                    <span className="font-body-lg text-body-lg text-primary font-semibold tracking-widest">
                      {financeConfig.bankAccountNo}
                    </span>
                    <button
                      onClick={() => handleCopy(financeConfig.bankAccountNo.replace(/\s/g, ''), '银行账号')}
                      className="text-outline hover:text-primary transition-colors p-1"
                      title="复制"
                    >
                      <Icon name="content_copy" size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-4 text-on-surface-variant">暂无银行转账信息</div>
            )}

            {/* Tip */}
            <div className="p-4 bg-surface-container-low rounded-lg flex gap-3">
              <Icon name="info" size={20} className="text-primary shrink-0 mt-0.5" />
              <p className="text-caption font-caption text-on-surface-variant leading-normal">
                请确保在转账附言中填写您的注册手机号，以便加速审核进度。
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Submission Form */}
        <div className="lg:col-span-7">
          <div className="bg-surface-container-lowest p-8 md:p-12 rounded-xl border border-surface-variant">
            <div className="space-y-stack-md">
              {/* Amount Field */}
              <div className="space-y-2">
                <label className="font-label-sm text-label-sm text-primary" htmlFor="amount">
                  预估到账金额 (CNY)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-primary text-lg">
                    ¥
                  </span>
                  <input
                    id="amount"
                    className="w-full pl-10 pr-4 py-4 bg-surface-bright border border-outline-variant rounded-lg focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all font-h3 text-h3"
                    placeholder="0.00"
                    type="number"
                    step="0.01"
                    min="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
                <p className="font-caption text-caption text-on-surface-variant">
                  请输入您实际转账的金额
                </p>
              </div>

              {/* Proof Image */}
              <div className="space-y-2">
                <label className="font-label-sm text-label-sm text-primary" htmlFor="proofImage">
                  转账凭证（可选）
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                    <Icon name="upload" size={18} />
                  </span>
                  <input
                    id="proofImage"
                    className="w-full pl-11 pr-4 py-3 bg-surface-bright border border-outline-variant rounded-lg focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all font-body-md text-body-md text-on-surface placeholder:text-outline/60"
                    placeholder="粘贴转账截图链接"
                    value={proofImage}
                    onChange={(e) => setProofImage(e.target.value)}
                  />
                </div>
              </div>

              {/* Remark */}
              <div className="space-y-2">
                <label className="font-label-sm text-label-sm text-primary" htmlFor="remark">
                  备注（可选）
                </label>
                <textarea
                  id="remark"
                  className="w-full px-4 py-3 bg-surface-bright border border-outline-variant rounded-lg focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all font-body-md text-body-md text-on-surface placeholder:text-outline/60 resize-none"
                  placeholder="如有特殊说明请在此备注"
                  rows={3}
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                />
              </div>

              {/* Submit */}
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                loading={submitting}
                onClick={handleSubmit}
                disabled={!amount || Number(amount) <= 0}
              >
                提交充值申请 {amount && Number(amount) > 0 ? formatMoney(amount) : ''}
              </Button>

              <p className="font-caption text-caption text-on-surface-variant text-center">
                充值申请提交后需等待管理员审核通过后到账
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RechargePage;
