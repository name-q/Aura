import React, { useState, useEffect } from 'react';
import { balanceService, RechargeApplication } from '../../../services/balance';
import { toast } from '../../../components/ui/Toast';

const statusConfig: Record<string, { label: string; className: string }> = {
  PENDING: { label: '审核中', className: 'text-yellow-600' },
  APPROVED: { label: '已通过', className: 'text-green-600' },
  REJECTED: { label: '已驳回', className: 'text-error' },
};

const RechargeRecordsPage: React.FC = () => {
  const [records, setRecords] = useState<RechargeApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  useEffect(() => {
    setLoading(true);
    balanceService.getRechargeRecords({ page, pageSize })
      .then((res) => {
        setRecords(res.list);
        setTotal(res.total);
      })
      .catch((e) => toast.error(e?.message || '获取充值记录失败'))
      .finally(() => setLoading(false));
  }, [page]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="flex flex-col gap-stack-md">
      <h2 className="font-h3 text-h3 text-primary">充值记录</h2>

      <section className="bg-surface-container-lowest border border-surface-variant rounded-lg overflow-hidden">
        {/* Table Header */}
        <div className="hidden md:grid grid-cols-4 gap-4 px-6 py-4 bg-surface-container-low border-b border-surface-variant">
          <span className="font-label-sm text-label-sm text-on-surface-variant">日期</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant">金额</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant">状态</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant">备注</span>
        </div>

        {/* Table Body */}
        {loading ? (
          <div className="px-6 py-8 text-center text-on-surface-variant">加载中...</div>
        ) : records.length === 0 ? (
          <div className="px-6 py-8 text-center text-on-surface-variant">暂无充值记录</div>
        ) : (
          records.map((record) => {
            const status = statusConfig[record.status] || { label: record.status, className: 'text-gray-500' };
            return (
              <div
                key={record.id}
                className="grid grid-cols-1 md:grid-cols-4 gap-2 md:gap-4 px-6 py-4 border-b border-surface-variant last:border-b-0 hover:bg-surface-container-low transition-colors"
              >
                <span className="font-body-md text-body-md text-on-surface-variant">
                  {new Date(record.createdAt).toLocaleString('zh-CN')}
                </span>
                <span className="font-body-md text-body-md text-primary font-medium">
                  +¥{Number(record.amount).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </span>
                <span className={`font-label-sm text-label-sm ${status.className}`}>
                  {status.label}
                </span>
                <span className="font-body-md text-body-md text-on-surface-variant">
                  {record.remark || '-'}
                </span>
              </div>
            );
          })
        )}
      </section>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1 border border-surface-variant rounded text-label-sm disabled:opacity-50 hover:bg-surface-container-low transition-colors"
          >
            上一页
          </button>
          <span className="font-caption text-caption text-on-surface-variant">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1 border border-surface-variant rounded text-label-sm disabled:opacity-50 hover:bg-surface-container-low transition-colors"
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
};

export default RechargeRecordsPage;
