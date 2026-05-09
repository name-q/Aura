import React, { useState } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Tag } from '../../../components/ui/Tag';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';

interface Invoice {
  id: string;
  orderNo: string;
  amount: number;
  type: '增值税普通发票' | '增值税专用发票';
  title: string;
  status: 'pending' | 'issued' | 'rejected';
  createdAt: string;
}

const statusConfig: Record<string, { label: string; variant: 'default' | 'primary' | 'success' | 'warning' | 'error' }> = {
  pending: { label: '开票中', variant: 'warning' },
  issued: { label: '已开票', variant: 'success' },
  rejected: { label: '已驳回', variant: 'error' },
};

const mockInvoices: Invoice[] = [
  {
    id: 'inv-001',
    orderNo: 'ORD20240115001',
    amount: 21997,
    type: '增值税专用发票',
    title: '深圳市灵光科技有限公司',
    status: 'issued',
    createdAt: '2024-01-16',
  },
  {
    id: 'inv-002',
    orderNo: 'ORD20240112003',
    amount: 5999,
    type: '增值税普通发票',
    title: '深圳市灵光科技有限公司',
    status: 'pending',
    createdAt: '2024-01-13',
  },
];

const InvoicePage: React.FC = () => {
  const [showApply, setShowApply] = useState(false);
  const [invoiceType, setInvoiceType] = useState<'普通' | '专用'>('专用');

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
            <span className="font-body-md text-body-md text-primary">深圳市灵光科技有限公司</span>
          </div>
          <div>
            <span className="font-caption text-caption text-on-surface-variant block mb-1">税号</span>
            <span className="font-body-md text-body-md text-primary">91440300MA5EXAMPLE</span>
          </div>
          <div>
            <span className="font-caption text-caption text-on-surface-variant block mb-1">开户银行</span>
            <span className="font-body-md text-body-md text-primary">招商银行深圳南山支行</span>
          </div>
          <div>
            <span className="font-caption text-caption text-on-surface-variant block mb-1">银行账号</span>
            <span className="font-body-md text-body-md text-primary">7559 **** **** 8821</span>
          </div>
        </div>
      </section>

      {/* Invoice List */}
      <section className="bg-surface-container-lowest border border-surface-variant rounded-lg">
        <div className="px-6 py-4 border-b border-surface-variant">
          <h3 className="font-label-sm text-label-sm text-primary">开票记录</h3>
        </div>

        {mockInvoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant">
            <Icon name="description" size={48} className="mb-4 opacity-40" />
            <p className="font-body-md text-body-md">暂无开票记录</p>
          </div>
        ) : (
          <div className="divide-y divide-surface-variant">
            {mockInvoices.map((invoice) => (
              <div key={invoice.id} className="px-6 py-4 flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-3">
                    <span className="font-label-sm text-label-sm text-primary">{invoice.title}</span>
                    <Tag variant={statusConfig[invoice.status]?.variant || 'default'}>
                      {statusConfig[invoice.status]?.label}
                    </Tag>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-caption text-caption text-on-surface-variant">
                      订单: {invoice.orderNo}
                    </span>
                    <span className="font-caption text-caption text-on-surface-variant">
                      {invoice.type}
                    </span>
                    <span className="font-caption text-caption text-on-surface-variant">
                      {invoice.createdAt}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-label-sm text-label-sm text-primary">
                    ¥{invoice.amount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                  </span>
                  {invoice.status === 'issued' && (
                    <button className="font-caption text-caption text-primary hover:underline">
                      下载
                    </button>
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
              {(['专用', '普通'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setInvoiceType(type)}
                  className={`px-4 py-2 rounded border font-label-sm text-label-sm transition-colors ${
                    invoiceType === type
                      ? 'border-primary bg-primary/5 text-primary'
                      : 'border-surface-variant text-on-surface-variant hover:border-primary'
                  }`}
                >
                  增值税{type}发票
                </button>
              ))}
            </div>
          </div>

          <Input label="发票抬头" defaultValue="深圳市灵光科技有限公司" />
          <Input label="税号" defaultValue="91440300MA5EXAMPLE" />
          <Input label="关联订单号" placeholder="请输入订单号" />

          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setShowApply(false)}>取消</Button>
            <Button onClick={() => setShowApply(false)}>提交申请</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default InvoicePage;
