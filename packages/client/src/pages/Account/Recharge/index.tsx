import React, { useState } from 'react';

import { Button } from '../../../components/ui/Button';

const presetAmounts = [1000, 2000, 5000, 10000, 20000, 50000];

const RechargePage: React.FC = () => {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(5000);
  const [customAmount, setCustomAmount] = useState('');

  const handleAmountSelect = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomAmount(e.target.value);
    setSelectedAmount(null);
  };

  return (
    <div className="flex flex-col gap-stack-md">
      <h2 className="font-h3 text-h3 text-primary">账户充值</h2>

      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
        <div className="mb-8">
          <span className="font-caption text-caption text-on-surface-variant block mb-1">当前余额</span>
          <span className="font-h2 text-h2 text-primary">¥12,580.00</span>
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

        <Button variant="primary" size="lg" className="w-full">
          确认充值 ¥{(selectedAmount || Number(customAmount) || 0).toLocaleString()}
        </Button>
      </section>
    </div>
  );
};

export default RechargePage;
