import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Pagination } from '../../../components/ui/Pagination';
import { balanceService, type RechargeApplication } from '../../../services/balance';
import { toast } from '../../../components/ui/Toast';
import { formatMoney } from '../../../utils/money';

const statusConfig: Record<string, { label: string; className: string; bgClass: string }> = {
  PENDING: { label: '待审核', className: 'text-yellow-700', bgClass: 'bg-yellow-50' },
  APPROVED: { label: '已完成', className: 'text-green-700', bgClass: 'bg-green-50' },
  REJECTED: { label: '已驳回', className: 'text-error', bgClass: 'bg-red-50' },
};

const statusOptions = [
  { value: '', label: '全部状态' },
  { value: 'PENDING', label: '待审核' },
  { value: 'APPROVED', label: '已完成' },
  { value: 'REJECTED', label: '已驳回' },
];

/** 日期输入组件 - 点击整个区域都能触发日期选择 */
const DateInput: React.FC<{ value: string; onChange: (v: string) => void; placeholder?: string }> = ({ value, onChange, placeholder = '选择日期' }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const formatDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    return `${y}/${m}/${d}`;
  };

  return (
    <div
      className="relative flex-1 cursor-pointer"
      onClick={() => inputRef.current?.showPicker?.()}
    >
      <input
        ref={inputRef}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        style={{ zIndex: 1 }}
      />
      <div className="flex items-center h-11 px-4 rounded-lg border border-outline-variant bg-surface-bright text-body-md font-body-md">
        <Icon name="calendar_today" size={16} className="text-on-surface-variant mr-2 shrink-0" />
        <span className={value ? 'text-on-surface' : 'text-on-surface-variant'}>
          {value ? formatDisplay(value) : placeholder}
        </span>
      </div>
    </div>
  );
};

const RechargeRecordsPage: React.FC = () => {
  const [records, setRecords] = useState<RechargeApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const pageSize = 20;

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await balanceService.getRechargeRecords({
        page,
        pageSize,
        status: status || undefined,
      });
      setRecords(res.list);
      setTotal(res.total);
    } catch (e: any) {
      toast.error(e?.message || '获取充值记录失败');
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleFilter = () => {
    setPage(1);
    fetchRecords();
  };

  // 按日期过滤（前端过滤）
  const filteredRecords = records.filter((record) => {
    if (!startDate && !endDate) return true;
    const recordDate = new Date(record.createdAt).toISOString().split('T')[0];
    if (startDate && recordDate < startDate) return false;
    if (endDate && recordDate > endDate) return false;
    return true;
  });

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Header */}
      <div>
        <h1 className="font-h2 text-h2 text-primary mb-2">充值记录</h1>
        <p className="text-on-surface-variant font-body-md">查看您的历史账户充值记录与当前状态</p>
      </div>

      {/* Filter Bar */}
      <div className="bg-surface-container-lowest p-4 sm:p-6 rounded-xl border border-surface-variant">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-6">
          {/* Date Range */}
          <div className="flex-1">
            <label className="block font-caption text-caption text-on-surface-variant mb-2">
              选择日期范围
            </label>
            <div className="flex items-center gap-2 sm:gap-3">
              <DateInput value={startDate} onChange={setStartDate} placeholder="开始日期" />
              <span className="text-on-surface-variant text-sm shrink-0">至</span>
              <DateInput value={endDate} onChange={setEndDate} placeholder="结束日期" />
            </div>
          </div>

          {/* Status Filter */}
          <div className="w-full sm:w-40">
            <label className="block font-caption text-caption text-on-surface-variant mb-2">
              状态筛选
            </label>
            <div className="relative">
              <select
                className="w-full h-11 px-4 pr-9 rounded-lg border border-outline-variant bg-surface-bright focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary font-body-md text-body-md text-on-surface appearance-none cursor-pointer"
                value={status}
                onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">
                <Icon name="expand_more" size={20} />
              </span>
            </div>
          </div>

          {/* Filter Button */}
          <button
            onClick={handleFilter}
            className="h-11 px-6 bg-primary text-on-primary rounded-lg font-label-sm text-label-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shrink-0"
          >
            <Icon name="filter_list" size={18} />
            筛选
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface-container-lowest rounded-xl border border-surface-variant overflow-hidden">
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
        ) : filteredRecords.length === 0 ? (
          <div className="px-6 py-12 text-center text-on-surface-variant">
            <Icon name="receipt_long" size={48} className="mx-auto mb-4 text-outline" />
            <p className="font-body-md text-body-md">暂无充值记录</p>
          </div>
        ) : (
          filteredRecords.map((record) => {
            const statusInfo = statusConfig[record.status] || { label: record.status, className: 'text-gray-500', bgClass: 'bg-gray-50' };
            return (
              <div
                key={record.id}
                className="grid grid-cols-1 md:grid-cols-4 gap-2 md:gap-4 px-6 py-4 border-b border-surface-variant last:border-b-0 hover:bg-surface-container-low transition-colors"
              >
                <span className="font-body-md text-body-md text-on-surface-variant">
                  {new Date(record.createdAt).toLocaleString('zh-CN')}
                </span>
                <span className="font-body-md text-body-md text-primary font-medium">
                  {formatMoney(record.amount, '+¥')}
                </span>
                <span>
                  <span className={`inline-block px-2.5 py-0.5 rounded font-caption text-caption font-medium ${statusInfo.className} ${statusInfo.bgClass}`}>
                    {statusInfo.label}
                  </span>
                </span>
                <span className="font-body-md text-body-md text-on-surface-variant">
                  {record.remark || '-'}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {!loading && total > pageSize && (
        <Pagination
          current={page}
          total={total}
          pageSize={pageSize}
          onChange={setPage}
        />
      )}
    </div>
  );
};

export default RechargeRecordsPage;
