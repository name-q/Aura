import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';
import { Tag } from '../../../components/ui/Tag';
import { Tabs } from '../../../components/ui/Tabs';
import { Button } from '../../../components/ui/Button';
import { Empty } from '../../../components/ui/Empty';
import { Pagination } from '../../../components/ui/Pagination';
import { invoiceService, InvoiceData } from '../../../services/invoice';
import { toast } from '../../../components/ui/Toast';

const statusConfig: Record<string, { label: string; variant: 'default' | 'primary' | 'success' | 'warning' | 'error' }> = {
  PENDING: { label: '待审核', variant: 'warning' },
  APPROVED: { label: '已通过', variant: 'primary' },
  ISSUED: { label: '已开具', variant: 'success' },
  REJECTED: { label: '已拒绝', variant: 'error' },
};

const typeLabels: Record<string, string> = {
  NORMAL: '增值税普通发票',
  SPECIAL: '增值税专用发票',
};

const tabItems = [
  { key: 'ALL', label: '全部' },
  { key: 'PENDING', label: '待审核' },
  { key: 'APPROVED', label: '已通过' },
  { key: 'ISSUED', label: '已开具' },
  { key: 'REJECTED', label: '已拒绝' },
];

const InvoicePage: React.FC = () => {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const params: { page: number; pageSize: number; status?: string } = { page, pageSize };
      if (activeTab !== 'ALL') {
        params.status = activeTab;
      }
      const res = await invoiceService.getInvoices(params);
      setInvoices(res.list);
      setTotal(res.total);
    } catch (e: any) {
      toast.error(e?.message || '获取发票列表失败');
    } finally {
      setLoading(false);
    }
  }, [activeTab, page]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleTabChange = (key: string) => {
    setActiveTab(key);
    setPage(1);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const formatAmount = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return num.toLocaleString('zh-CN', { minimumFractionDigits: 2 });
  };

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="font-h3 text-h3 text-primary">发票管理</h2>
        <Button
          onClick={() => navigate('/account/invoice/apply')}
          size="sm"
        >
          <span className="flex items-center gap-2">
            <Icon name="add" size={16} />
            申请开票
          </span>
        </Button>
      </div>

      {/* Status Tabs */}
      <Tabs items={tabItems} activeKey={activeTab} onChange={handleTabChange} />

      {/* Invoice List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : invoices.length === 0 ? (
        <Empty description={activeTab === 'ALL' ? '暂无发票记录' : '暂无该状态的发票'} />
      ) : (
        <div className="flex flex-col gap-4">
          {invoices.map((invoice) => (
            <div
              key={invoice.id}
              onClick={() => navigate(`/account/invoice/${invoice.id}`)}
              className="bg-surface-container-lowest border border-surface-variant rounded-lg p-5 cursor-pointer hover:border-primary/30 hover:shadow-sm transition-all active:scale-[0.99]"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon
                    name={invoice.type === 'SPECIAL' ? 'receipt_long' : 'receipt'}
                    size={20}
                    className="text-on-surface-variant flex-shrink-0"
                  />
                  <span className="font-label-sm text-label-sm text-primary truncate">
                    {invoice.title}
                  </span>
                </div>
                <Tag variant={statusConfig[invoice.status]?.variant || 'default'}>
                  {statusConfig[invoice.status]?.label || invoice.status}
                </Tag>
              </div>

              {/* Card Body */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="font-caption text-caption text-on-surface-variant">
                    {typeLabels[invoice.type] || invoice.type}
                  </span>
                  <span className="font-caption text-caption text-on-surface-variant">
                    {formatDate(invoice.createdAt)}
                  </span>
                  {invoice.invoiceOrders && invoice.invoiceOrders.length > 0 && (
                    <span className="font-caption text-caption text-on-surface-variant">
                      {invoice.invoiceOrders.length} 个订单
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-h3 text-h3 text-primary">
                    ¥{formatAmount(invoice.amount)}
                  </span>
                  <Icon name="chevron_right" size={18} className="text-on-surface-variant" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > pageSize && (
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

export default InvoicePage;
