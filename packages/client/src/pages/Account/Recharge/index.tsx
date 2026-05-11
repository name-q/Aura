import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { balanceService } from '../../../services/balance';
import { toast } from '../../../components/ui/Toast';
import { formatMoney, parseAmount } from '../../../utils/money';

const presetAmounts = [1000, 2000, 5000, 10000, 20000, 50000];

const RechargePage: React.FC = () => {
  const navigate = useNavigate();
  const [selectedAmount, setSelectedAmount] = useState<number | null>(5000);
  const [customAmount, setCustomAmount] = useState('');
  const [balance, setBalance] = useState<string>('0.00');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    balanceService.getBalance()
      .then((info) => {
        if (info) {
          // 安全解析余额，避免 NaN
          const num = parseAmount(info.balance);
          setBalance(num.toFixed(2));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleAmountSelect = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomAmount(e.target.value);
    setSelectedAmount(null);
  };

  const handleSubmit = async () => {
    const amount = selectedAmount || Number(customAmount);
    if (!amount || amount <= 0) {
      toast.error('请选择或输入充值金额');
      return;
    }
    setSubmitting(true);
    try {
      await balanceService.applyRecharge({ amount });
      toast.success('充值申请已提交，等待审核');
      navigate('/account/recharge-records');
    } catch (e: any) {
      toast.error(e?.message || '充值申请失败');
    } finally {
      setSubmitting(false);
    }
  };

  const finalAmount = selectedAmount || Number(customAmount) || 0;

  return (
    <div className="flex flex-col gap-stack-md">
      <h2 className="font-h3 text-h3 text-primary">账户充值</h2>

      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
        <div className="mb-8">
          <span className="font-caption text-caption text-on-surface-variant block mb-1">当前余额</span>
          <span className="font-h2 text-h2 text-primary">
            {loading ? '...' : formatMoney(balance)}
          </span>
        </div>

        <h3 className="font-label-sm text-label-sm text-on-surface mb-4">选择充值金额</h3>
        <div className="grid grid-cols-3 gap-4 mb-6">
          {presetAmounts.map((amount) => (
            <button
              key={amount}
              className={`py-4 rounded-lg font-label-sm text-label-sm transition-colors ${
                selectedAmount === amount
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface border border-surface-variant text-primary hover:bg-surface-container-low'
              }`}
              onClick={() => handleAmountSelect(amount)}
            >
              ¥{amount.toLocaleString()}
            </button>
          ))}
        </div>

        <div className="mb-8">
          <label className="font-label-sm text-label-sm text-on-surface block mb-2">
            自定义金额
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-4 flex items-center text-on-surface-variant font-body-md">
              ¥
            </span>
            <input
              className="w-full h-[48px] pl-8 pr-4 bg-surface-bright border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline/60"
              placeholder="输入金额"
              type="number"
              value={customAmount}
              onChange={handleCustomChange}
            />
          </div>
        </div>

        <Button
          variant="primary"
          size="lg"
          className="w-full"
          loading={submitting}
          onClick={handleSubmit}
          disabled={finalAmount <= 0}
        >
          确认充值 ¥{finalAmount.toLocaleString()}
        </Button>

        <p className="font-caption text-caption text-on-surface-variant mt-4 text-center">
          充值申请提交后需等待管理员审核通过后到账
        </p>
      </section>
    </div>
  );
};

export default RechargePage;
