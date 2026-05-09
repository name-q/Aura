import React, { useState, useEffect } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Tag } from '../../../components/ui/Tag';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { invoiceService, InvoiceData } from '../../../services/invoice';
import { profileService } from '../../../services/profile';
import { toast } from '../../../components/ui/Toast';

const statusConfig: Record<string, { label: string; variant: 'default' | 'primary' | 'success' | 'warning' | 'error' }> = {
  PENDING: { label: '审核中', variant: 'warning' },
  APPROVED: { label: '已审核', variant: 'primary' },
  ISSUED: { label: '已开票', variant: 'success' },
  REJECTED: { label: '已驳回', variant: 'error' },
};

const typeLabels: Record<string, string> = {
  NORMAL: '增值税普通发票',
  SPECIAL: '增值税专用发票',
};

const InvoicePage: React.FC = () => {
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showApply, setShowApply] = useState(false);
  const [invoiceType, setInvoiceType] = useState<'NORMAL' | 'SPECIAL'>('SPECIAL');
  const [title, setTitle] = useState('');
  const [taxNo, setTaxNo] = useState('');
  const [orderIds, setOrderIds] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [enterpriseName, setEnterpriseName] = useState('');

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const res = await invoiceService.getInvoices({ page: 1, pageSize: 50 });
      setInvoices(res.list);
    } catch (e: any) {
      toast.error(e?.message || '获取发票列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
    // 获取企业名称作为默认抬头
    profileService.getProfile().then((profile) => {
      if (profile?.enterprise) {
        setEnterpriseName(profile.enterprise.name);
        setTitle(profile.enterprise.name);
      }
    }).catch(() => {});
  }, []);

  const handleSubmit = async () => {
    if (!orderIds.trim()) {
      toast.error('请输入订单ID');
      return;
    }
    if (!title.trim()) {
      toast.error('请输入发票抬头');
      return;
    }

    setSubmitting(true);
    try {
      const ids = orderIds.split(/[,，\s]+/).filter(Boolean);
      await invoiceService.createInvoice({
        orderIds: ids,
        type: invoiceType,
        title: title.trim(),
        taxNo: taxNo.trim() || undefined,
      });
      toast.success('开票申请已提交');
      setShowApply(false);
      setOrderIds('');
      fetchInvoices();
    } catch (e: any) {
      toast.error(e?.message || '申请失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="font-h3 text-h3 text-primary">发票管理</h2>
        <button
          onClick={() => setShowApply(true)}
          className="flex items-center gap-2 bg-primary text-on-primary font-label-sm text-label-sm py-2.5 px-5 rounded hover:opacity-90 transition-opacity"
        >
          <Icon name="add" size={18} />
          申请开票
        </button>
      </div>

      {/* Invoice Info Card */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <h3 className="font-label-sm text-label-sm text-primary mb-4">开票信息</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <span className="font-caption text-caption text-on-surface-variant block mb-1">公司名称</span>
            <span className="font-body-md text-body-md text-primary">{enterpriseName || '-'}</span>
          </div>
        </div>
      </section>

      {/* Invoice List */}
      <section className="bg-surface-container-lowest border border-surface-variant rounded-lg">
        <div className="px-6 py-4 border-b border-surface-variant">
          <h3 className="font-label-sm text-label-sm text-primary">开票记录</h3>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant">
            <p className="font-body-md text-body-md">加载中...</p>
          </div>
        ) : invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant">
            <Icon name="description" size={48} className="mb-4 opacity-40" />
            <p className="font-body-md text-body-md">暂无开票记录</p>
          </div>
        ) : (
          <div className="divide-y divide-surface-variant">
            {invoices.map((invoice) => (
              <div key={invoice.id} className="px-6 py-4 flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-3">
                    <span className="font-label-sm text-label-sm text-primary">{invoice.title}</span>
                    <Tag variant={statusConfig[invoice.status]?.variant || 'default'}>
                      {statusConfig[invoice.status]?.label || invoice.status}
                    </Tag>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-caption text-caption text-on-surface-variant">
                      {typeLabels[invoice.type] || invoice.type}
                    </span>
                    <span className="font-caption text-caption text-on-surface-variant">
                      {new Date(invoice.createdAt).toLocaleDateString('zh-CN')}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-label-sm text-label-sm text-primary">
                    ¥{Number(invoice.amount).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                  </span>
                  {invoice.status === 'ISSUED' && invoice.fileUrl && (
                    <a
                      href={invoice.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-caption text-caption text-primary hover:underline"
                    >
                      下载
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Apply Invoice Modal */}
      <Modal open={showApply} title="申请开票" onClose={() => setShowApply(false)}>
        <div className="flex flex-col gap-4 p-2">
          {/* Invoice Type */}
          <div>
            <label className="font-label-sm text-label-sm text-primary block mb-2">发票类型</label>
            <div className="flex gap-3">
              {(['SPECIAL', 'NORMAL'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setInvoiceType(type)}
                  className={`px-4 py-2 rounded border font-label-sm text-label-sm transition-colors ${
                    invoiceType === type
                      ? 'border-primary bg-primary/5 text-primary'
                      : 'border-surface-variant text-on-surface-variant hover:border-primary'
                  }`}
                >
                  {typeLabels[type]}
                </button>
              ))}
            </div>
          </div>

          <Input
            label="发票抬头"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Input
            label="税号"
            value={taxNo}
            onChange={(e) => setTaxNo(e.target.value)}
            placeholder="选填"
          />
          <Input
            label="关联订单ID"
            value={orderIds}
            onChange={(e) => setOrderIds(e.target.value)}
            placeholder="输入订单ID，多个用逗号分隔"
          />

          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setShowApply(false)}>取消</Button>
            <Button onClick={handleSubmit} loading={submitting}>提交申请</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default InvoicePage;
