import React, { useState, useEffect, useCallback } from 'react';
import { parseAmount } from '../../../../utils/money';
import { useParams, useNavigate } from 'react-router-dom';
import { Icon } from '../../../../components/ui/Icon';
import { Tag } from '../../../../components/ui/Tag';
import { Card } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Timeline, TimelineItem } from '../../../../components/ui/Timeline';
import { FilePreview } from '../../../../components/ui/FilePreview';
import { Loading } from '../../../../components/ui/Loading';
import { toast } from '../../../../components/ui/Toast';
import { invoiceService, InvoiceData } from '../../../../services/invoice';

const statusConfig: Record<string, { label: string; variant: 'default' | 'primary' | 'success' | 'warning' | 'error'; color: 'primary' | 'success' | 'warning' | 'error' | 'default' }> = {
  PENDING: { label: '待审核', variant: 'warning', color: 'warning' },
  APPROVED: { label: '已通过', variant: 'primary', color: 'primary' },
  ISSUED: { label: '已开具', variant: 'success', color: 'success' },
  REJECTED: { label: '已拒绝', variant: 'error', color: 'error' },
};

const typeLabels: Record<string, string> = {
  NORMAL: '增值税普通发票',
  SPECIAL: '增值税专用发票',
};

const actionLabels: Record<string, string> = {
  CREATED: '提交申请',
  APPROVED: '审核通过',
  REJECTED: '审核拒绝',
  ISSUED: '已开具',
  UPDATED: '信息修改',
  UPLOADED: '上传文件',
};

const InvoiceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await invoiceService.getInvoiceDetail(id);
      setInvoice(data);
    } catch (e: any) {
      toast.error(e?.message || '获取发票详情失败');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAmount = (amount: string | number) => {
    const num = parseAmount(amount);
    return num.toLocaleString('zh-CN', { minimumFractionDigits: 2 });
  };

  if (loading) {
    return <Loading fullscreen />;
  }

  if (!invoice) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Icon name="error_outline" size={48} className="text-on-surface-variant/40 mb-4" />
        <p className="font-body-md text-body-md text-on-surface-variant mb-4">发票不存在</p>
        <Button variant="outline" onClick={() => navigate('/account/invoice')}>
          返回列表
        </Button>
      </div>
    );
  }

  const status = statusConfig[invoice.status] || statusConfig.PENDING;

  // Build timeline items from logs
  const timelineItems: TimelineItem[] = (invoice.logs || []).map((log) => ({
    title: `${actionLabels[log.action] || log.action}`,
    description: log.operatorName + (log.content?.remark ? ` - ${log.content.remark}` : ''),
    time: formatDate(log.createdAt),
    color: log.action === 'REJECTED' ? 'error' : log.action === 'ISSUED' ? 'success' : 'primary',
  }));

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/account/invoice')}
          className="p-2 hover:bg-surface-container-low rounded-full transition-colors"
        >
          <Icon name="arrow_back" size={20} />
        </button>
        <h2 className="font-h3 text-h3 text-primary">发票详情</h2>
      </div>

      {/* Status Card */}
      <Card>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
              invoice.status === 'ISSUED' ? 'bg-green-50' :
              invoice.status === 'REJECTED' ? 'bg-red-50' :
              invoice.status === 'APPROVED' ? 'bg-blue-50' : 'bg-yellow-50'
            }`}>
              <Icon
                name={
                  invoice.status === 'ISSUED' ? 'check_circle' :
                  invoice.status === 'REJECTED' ? 'cancel' :
                  invoice.status === 'APPROVED' ? 'verified' : 'schedule'
                }
                size={24}
                className={
                  invoice.status === 'ISSUED' ? 'text-green-600' :
                  invoice.status === 'REJECTED' ? 'text-red-600' :
                  invoice.status === 'APPROVED' ? 'text-blue-600' : 'text-yellow-600'
                }
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-h3 text-h3 text-primary">{status.label}</span>
                <Tag variant={status.variant}>{typeLabels[invoice.type]}</Tag>
              </div>
              <p className="font-caption text-caption text-on-surface-variant mt-1">
                申请时间：{formatDate(invoice.createdAt)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="font-caption text-caption text-on-surface-variant block">开票金额</span>
            <span className="font-h2 text-h2 text-primary">¥{formatAmount(invoice.amount)}</span>
            {invoice.taxAmount && (
              <span className="font-caption text-caption text-on-surface-variant block">
                税额：¥{formatAmount(invoice.taxAmount)}
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* Basic Info */}
      <Card>
        <h3 className="font-label-sm text-label-sm text-primary mb-4">开票信息</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InfoRow label="发票抬头" value={invoice.title} />
          <InfoRow label="税号" value={invoice.taxNo || '-'} />
          {invoice.type === 'SPECIAL' && (
            <>
              <InfoRow label="开户银行" value={invoice.bankName || '-'} />
              <InfoRow label="银行账号" value={invoice.bankAccount || '-'} />
              <InfoRow label="公司地址" value={invoice.companyAddr || '-'} />
              <InfoRow label="公司电话" value={invoice.companyPhone || '-'} />
            </>
          )}
          {invoice.userRemark && (
            <div className="sm:col-span-2">
              <InfoRow label="备注" value={invoice.userRemark} />
            </div>
          )}
          {invoice.remark && (
            <div className="sm:col-span-2">
              <InfoRow label="审核备注" value={invoice.remark} />
            </div>
          )}
        </div>
      </Card>

      {/* Related Orders */}
      {invoice.invoiceOrders && invoice.invoiceOrders.length > 0 && (
        <Card>
          <h3 className="font-label-sm text-label-sm text-primary mb-4">关联订单</h3>
          <div className="flex flex-col gap-4">
            {invoice.invoiceOrders.map((io) => (
              <div key={io.id} className="border border-outline-variant/30 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-label-sm text-label-sm text-primary">{io.orderNo}</span>
                  <div className="text-right">
                    <span className="font-label-sm text-label-sm text-primary">
                      ¥{formatAmount(io.amount)}
                    </span>
                    <span className="font-caption text-caption text-on-surface-variant ml-2">
                      (税额 ¥{formatAmount(io.taxAmount)})
                    </span>
                  </div>
                </div>
                {/* Items */}
                <div className="flex flex-col gap-2">
                  {(io.itemsSnapshot as any[]).map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-caption">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-on-surface truncate">{item.productName}</span>
                        <span className="text-on-surface-variant">×{item.quantity}</span>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className="text-on-surface-variant">{item.taxRate}%</span>
                        <span className="text-on-surface">¥{item.taxAmount}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Invoice Files */}
      {invoice.files && invoice.files.length > 0 && (
        <Card>
          <h3 className="font-label-sm text-label-sm text-primary mb-4">发票文件</h3>
          <FilePreview files={invoice.files} />
        </Card>
      )}

      {/* Operation Timeline */}
      {timelineItems.length > 0 && (
        <Card>
          <h3 className="font-label-sm text-label-sm text-primary mb-4">操作轨迹</h3>
          <Timeline items={timelineItems} />
        </Card>
      )}
    </div>
  );
};

// Helper component
const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <span className="font-caption text-caption text-on-surface-variant block mb-1">{label}</span>
    <span className="font-body-md text-body-md text-primary">{value}</span>
  </div>
);

export default InvoiceDetailPage;
