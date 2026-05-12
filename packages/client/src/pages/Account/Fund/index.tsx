import React, { useState, useEffect } from 'react';
import { getErrorMessage } from '../../../services/api';
import { Link } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';
import { Loading } from '../../../components/ui/Loading';
import { Pagination } from '../../../components/ui/Pagination';
import { toast } from '../../../components/ui/Toast';
import { balanceService, type BalanceInfo, type BalanceRecord, type FinanceConfig } from '../../../services/balance';
import { parseAmount, formatMoney } from '../../../utils/money';

const typeLabels: Record<string, string> = {
  RECHARGE: '充值',
  CONSUME: '采购支出',
  REFUND: '退款',
};

const FundPage: React.FC = () => {
  const [balanceInfo, setBalanceInfo] = useState<BalanceInfo | null>(null);
  const [financeConfig, setFinanceConfig] = useState<FinanceConfig | null>(null);
  const [records, setRecords] = useState<BalanceRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const info = await balanceService.getBalance();
        setBalanceInfo(info);
      } catch {
        // 余额接口失败时静默处理
      }
    };
    const fetchFinanceConfig = async () => {
      try {
        const config = await balanceService.getFinanceConfig();
        setFinanceConfig(config);
      } catch {
        // 静默处理
      }
    };
    fetchBalance();
    fetchFinanceConfig();
  }, []);

  useEffect(() => {
    const fetchRecords = async () => {
      setLoading(true);
      try {
        const res = await balanceService.getRecords({ page, pageSize: 10 });
        setRecords(res.list);
        setTotal(res.total);
      } catch (err) {
        toast.error(getErrorMessage(err, '获取交易记录失败'));
      } finally {
        setLoading(false);
      }
    };
    fetchRecords();
  }, [page]);

  const formatBalance = (val: string | undefined) => {
    const num = parseAmount(val);
    return num.toLocaleString('zh-CN', { minimumFractionDigits: 2 });
  };

  const formatAmount = (type: string, amount: string) => {
    const num = parseAmount(amount);
    if (type === 'CONSUME') return `-¥${Math.abs(num).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}`;
    return `+¥${Math.abs(num).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}`;
  };

  // 计算余额占初始额度的百分比
  const getBalancePercentage = () => {
    if (!balanceInfo || !financeConfig) return 0;
    const balance = parseAmount(balanceInfo.balance);
    const credit = parseAmount(financeConfig.initialCredit);
    if (credit <= 0) return 0;
    return Math.min(100, Math.max(0, (balance / credit) * 100));
  };

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Dashboard Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="font-h2 text-h2 text-primary mb-2">资金管理</h1>
          <p className="text-on-surface-variant font-body-md">查看您的可用余额并管理账户充值</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/account/recharge-records"
            className="px-6 py-2.5 border border-surface-variant bg-surface-container-lowest text-primary font-label-sm text-label-sm rounded-full hover:bg-surface-container-low transition-colors"
          >
            查看充值记录
          </Link>
          <Link
            to="/account/recharge"
            className="px-6 py-2.5 bg-primary text-on-primary font-label-sm text-label-sm rounded-full hover:opacity-90 transition-opacity"
          >
            余额充值
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        {/* Left Side: Balance & Notice */}
        <div className="lg:col-span-5 space-y-6">
          {/* Balance Card */}
          <div className="bg-surface-container-low rounded-2xl p-8 border border-surface-variant">
            <p className="font-label-sm text-label-sm text-on-surface-variant mb-2">
              当前可用余额{balanceInfo?.enterpriseName ? `（${balanceInfo.enterpriseName}）` : ''}
            </p>
            <div className="font-h1 text-h1 text-primary tracking-tight mb-8">
              <span className="text-h3 mr-1 font-medium text-on-surface-variant">¥</span>
              {formatBalance(balanceInfo?.balance)}
            </div>

            {/* Progress bar */}
            {financeConfig && (
              <div className="space-y-3">
                <div className="flex justify-between items-end text-sm">
                  <span className="text-on-surface-variant font-caption text-caption">初始额度</span>
                  <span className="text-primary font-label-sm text-label-sm font-medium">
                    {formatMoney(financeConfig.initialCredit)}
                  </span>
                </div>
                <div className="w-full bg-surface-variant h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-primary h-full rounded-full transition-all duration-500"
                    style={{ width: `${getBalancePercentage()}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Notice Section */}
          {financeConfig && (
            <div className="bg-surface-container-low rounded-2xl p-6 border border-surface-variant">
              <div className="flex gap-4">
                <Icon name="info" size={20} className="text-on-surface-variant shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-label-sm text-label-sm text-primary mb-1.5">结账日提醒</h3>
                  <p className="font-caption text-caption text-on-surface-variant leading-relaxed">
                    每月{financeConfig.billingDay}号为结账日。当余额不足初始额度（{formatMoney(financeConfig.initialCredit)}）时，将禁止使用余额支付。请务必在每月{financeConfig.billingDay}号前确保充值余额 ≥ {formatMoney(financeConfig.initialCredit)}。
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Transactions */}
        <div className="lg:col-span-7">
          <div className="flex justify-between items-end mb-6">
            <h2 className="font-h3 text-h3 text-primary">最近交易</h2>
          </div>

          <div className="bg-surface-container-lowest rounded-xl border border-surface-variant">
            {loading ? (
              <div className="flex justify-center py-8">
                <Loading />
              </div>
            ) : records.length === 0 ? (
              <div className="text-center py-12 text-on-surface-variant">
                <Icon name="receipt_long" size={48} className="mx-auto mb-4 text-outline" />
                <p className="font-body-md text-body-md">暂无交易记录</p>
              </div>
            ) : (
              <div className="divide-y divide-surface-variant">
                {records.map((record) => {
                  const isIncome = record.type !== 'CONSUME';
                  return (
                    <div
                      key={record.id}
                      className="flex items-start justify-between py-5 px-6"
                    >
                      <div className="flex gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                          isIncome ? 'bg-green-50' : 'bg-surface-container'
                        }`}>
                          <Icon
                            name={isIncome ? 'account_balance' : 'local_mall'}
                            size={18}
                            className={isIncome ? 'text-green-600' : 'text-on-surface-variant'}
                          />
                        </div>
                        <div>
                          <p className="font-label-sm text-label-sm text-primary mb-0.5">
                            {typeLabels[record.type] || record.type}
                          </p>
                          <p className="font-caption text-caption text-on-surface-variant">
                            {record.remark || ''} · {new Date(record.createdAt).toLocaleDateString('zh-CN')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-label-sm text-label-sm mb-1 ${
                          isIncome ? 'text-green-600' : 'text-primary'
                        }`}>
                          {formatAmount(record.type, record.amount)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {!loading && total > 10 && (
            <Pagination
              current={page}
              total={total}
              pageSize={10}
              onChange={setPage}
              className="mt-6"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default FundPage;
