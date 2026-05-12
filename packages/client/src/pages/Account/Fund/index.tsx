import React, { useState, useEffect } from 'react';
import { getErrorMessage } from '../../../services/api';
import { Link } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';
import { Loading } from '../../../components/ui/Loading';
import { Pagination } from '../../../components/ui/Pagination';
import { toast } from '../../../components/ui/Toast';
import { balanceService, type BalanceInfo, type BalanceRecord } from '../../../services/balance';
import { parseAmount } from '../../../utils/money';

const typeLabels: Record<string, string> = {
  RECHARGE: '充值',
  CONSUME: '采购支出',
  REFUND: '退款',
};

const FundPage: React.FC = () => {
  const [balanceInfo, setBalanceInfo] = useState<BalanceInfo | null>(null);
  const [records, setRecords] = useState<BalanceRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const info = await balanceService.getBalance();
        setBalanceInfo(info);
      } catch (err) {
        // 余额接口失败时静默处理
      }
    };
    fetchBalance();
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

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Balance Card */}
      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
        <h2 className="font-h3 text-h3 text-primary mb-6">账户余额</h2>
        <div className="flex items-end justify-between">
          <div>
            <span className="font-caption text-caption text-on-surface-variant block mb-2">
              可用余额{balanceInfo?.enterpriseName ? `（${balanceInfo.enterpriseName}）` : ''}
            </span>
            <span className="font-h1 text-h1 text-primary">¥{formatBalance(balanceInfo?.balance)}</span>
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
        <h2 className="font-h3 text-h3 text-primary mb-6">交易记录</h2>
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
          <div className="flex flex-col">
            {records.map((record) => {
              const isIncome = record.type !== 'CONSUME';
              return (
                <div
                  key={record.id}
                  className="flex items-center justify-between py-4 border-b border-surface-variant last:border-b-0"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      isIncome ? 'bg-green-50' : 'bg-surface-container'
                    }`}>
                      <Icon
                        name={isIncome ? 'add_circle' : 'remove_circle'}
                        size={20}
                        className={isIncome ? 'text-green-600' : 'text-on-surface-variant'}
                      />
                    </div>
                    <div>
                      <p className="font-label-sm text-label-sm text-primary">
                        {typeLabels[record.type] || record.type}
                      </p>
                      <p className="font-caption text-caption text-on-surface-variant">
                        {record.remark || ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-label-sm text-label-sm ${
                      isIncome ? 'text-green-600' : 'text-primary'
                    }`}>
                      {formatAmount(record.type, record.amount)}
                    </p>
                    <p className="font-caption text-caption text-on-surface-variant">
                      {new Date(record.createdAt).toLocaleDateString('zh-CN')}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && total > 10 && (
          <Pagination
            current={page}
            total={total}
            pageSize={10}
            onChange={setPage}
            className="mt-6"
          />
        )}
      </section>
    </div>
  );
};

export default FundPage;
