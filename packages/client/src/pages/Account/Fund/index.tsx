import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';

const FundPage: React.FC = () => {
  return (
    <div className="flex flex-col gap-stack-md">
      {/* Balance Card */}
      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
        <h2 className="font-h3 text-h3 text-primary mb-6">账户余额</h2>
        <div className="flex items-end justify-between">
          <div>
            <span className="font-caption text-caption text-on-surface-variant block mb-2">可用余额</span>
            <span className="font-h1 text-h1 text-primary">¥12,580.00</span>
          </div>
          <div className="flex gap-3">
            <Link
              to="/account/recharge"
              className="bg-primary text-on-primary font-label-sm text-label-sm py-3 px-6 rounded hover:opacity-90 transition-opacity"
            >
              充值
            </Link>
            <Link
              to="/account/recharge-records"
              className="border border-surface-variant text-primary font-label-sm text-label-sm py-3 px-6 rounded hover:bg-surface-container-low transition-colors"
            >
              充值记录
            </Link>
          </div>
        </div>
      </section>

      {/* Recent Transactions */}
      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
        <h2 className="font-h3 text-h3 text-primary mb-6">最近交易</h2>
        <div className="flex flex-col">
          {[
            { type: '采购支出', amount: '-¥3,299.00', date: '2024-01-15', desc: 'MacBook Pro 配件' },
            { type: '充值', amount: '+¥10,000.00', date: '2024-01-10', desc: '企业账户充值' },
            { type: '采购支出', amount: '-¥899.00', date: '2024-01-08', desc: '办公耗材' },
          ].map((tx, i) => (
            <div
              key={i}
              className="flex items-center justify-between py-4 border-b border-surface-variant last:border-b-0"
            >
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  tx.amount.startsWith('+') ? 'bg-green-50' : 'bg-surface-container'
                }`}>
                  <Icon
                    name={tx.amount.startsWith('+') ? 'add_circle' : 'remove_circle'}
                    size={20}
                    className={tx.amount.startsWith('+') ? 'text-green-600' : 'text-on-surface-variant'}
                  />
                </div>
                <div>
                  <p className="font-label-sm text-label-sm text-primary">{tx.type}</p>
                  <p className="font-caption text-caption text-on-surface-variant">{tx.desc}</p>
                </div>
              </div>
              <div className="text-right">
                <p className={`font-label-sm text-label-sm ${
                  tx.amount.startsWith('+') ? 'text-green-600' : 'text-primary'
                }`}>
                  {tx.amount}
                </p>
                <p className="font-caption text-caption text-on-surface-variant">{tx.date}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default FundPage;
