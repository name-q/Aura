import React, { useState, useRef } from 'react';
import { CheckCircle, ZoomIn, Info } from 'lucide-react';
import { Icon } from '../../../components/ui/Icon';
import { toast } from '../../../components/ui/Toast';
import api from '../../../services/api';
import type { OrderData } from '../../../services/order';

interface VoucherUploadSectionProps {
  order: OrderData;
  hasVoucher: boolean;
  showUpload: boolean;
  onSuccess: () => void;
}

export default function VoucherUploadSection({
  order,
  hasVoucher,
  showUpload,
  onSuccess,
}: VoucherUploadSectionProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (selectedFile: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!validTypes.includes(selectedFile.type)) {
      toast.error('仅支持 JPG、PNG 或 PDF 格式');
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      toast.error('文件大小不能超过 5MB');
      return;
    }
    setFile(selectedFile);
    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target?.result as string);
      reader.readAsDataURL(selectedFile);
    } else {
      setPreview('');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFileSelect(droppedFile);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) handleFileSelect(selectedFile);
  };

  const handleSubmit = async () => {
    if (!file) {
      toast.error('请先选择转账凭证文件');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('orderId', order.id);
      formData.append('orderNo', order.orderNo);

      await api.post('/client/orders/upload-voucher', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success('凭证上传成功');
      onSuccess();
    } catch (err: any) {
      toast.error(err?.message || '上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => toast.success('已复制'));
  };

  // 已上传凭证 → 回显（按设计稿两栏布局，右侧为凭证预览）
  if (hasVoucher) {
    return (
      <section className="border border-surface-variant rounded-lg p-6 bg-surface-container-lowest">
        <h2 className="font-h3 text-h3 text-primary mb-6">支付凭证</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* 左侧：收款账户信息（保持不变） */}
          <div className="bg-surface-container-low p-6 rounded-lg border border-surface-variant">
            <h3 className="text-lg font-medium text-primary mb-4 flex items-center gap-2">
              <Icon name="account_balance" size={20} className="text-on-surface-variant" />
              收款账户信息
            </h3>
            <div className="space-y-4">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant mb-1">
                  收款账户名称
                </span>
                <span className="font-medium text-primary">Aura 灵光集采商城</span>
              </div>
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant mb-1">
                  开户银行
                </span>
                <span className="font-medium text-primary">招商银行上海分行</span>
              </div>
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant mb-1">
                  银行账号
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-primary font-mono text-lg tracking-wider">
                    6222 8888 9999 1234
                  </span>
                  <button
                    className="text-on-surface-variant hover:text-primary transition-colors"
                    title="复制银行账号"
                    onClick={() => handleCopy('6222888899991234')}
                  >
                    <Icon name="content_copy" size={18} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 右侧：支付凭证预览 */}
          <div className="flex flex-col">
            <h3 className="text-lg font-medium text-primary mb-4">支付凭证预览</h3>
            <div className="relative flex-grow border border-surface-variant rounded-lg overflow-hidden group">
              {order.paymentVoucher!.endsWith('.pdf') ? (
                <div className="w-full h-full min-h-[200px] flex flex-col items-center justify-center gap-2 text-on-surface-variant bg-surface-container-low">
                  <Icon name="description" size={40} />
                  <span className="font-caption text-caption">PDF 凭证</span>
                </div>
              ) : (
                <img
                  src={order.paymentVoucher!}
                  alt="支付凭证"
                  className="w-full h-full object-cover"
                />
              )}
              {/* 左上角浮动标签 */}
              <div className="absolute top-3 left-3 bg-primary/80 text-on-primary px-3 py-1 rounded-full text-caption flex items-center gap-1 backdrop-blur-sm">
                <CheckCircle size={14} />
                已上传
              </div>
              {/* hover 放大按钮 */}
              <a
                href={order.paymentVoucher!}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
              >
                <span className="bg-white/90 p-2 rounded-full shadow-lg text-primary">
                  <ZoomIn size={24} />
                </span>
              </a>
            </div>
            <p className="mt-3 text-caption text-secondary flex items-center gap-1">
              <Info size={16} />
              财务团队正在核对您的汇款，预计 1-3 个工作日内完成审核。
            </p>
          </div>
        </div>
      </section>
    );
  }

  // 非待付款状态且无凭证 → 简单提示
  if (!showUpload) {
    return (
      <section className="border border-surface-variant rounded-lg p-6 bg-surface-container-lowest">
        <h2 className="font-h3 text-h3 text-primary mb-4">支付凭证</h2>
        <div className="flex items-center gap-3 text-on-surface-variant">
          <Icon name="info" size={18} />
          <span className="font-body-md text-body-md">暂未上传凭证</span>
        </div>
      </section>
    );
  }

  // 待付款 + 银行转账 + 未上传 → 内嵌上传区域
  return (
    <section className="border border-surface-variant rounded-lg p-6 bg-surface-container-lowest">
      <h2 className="font-h3 text-h3 text-primary mb-6">支付凭证</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* 左侧：收款账户信息 */}
        <div className="bg-surface-container-low p-6 rounded-lg border border-surface-variant">
          <h3 className="text-lg font-medium text-primary mb-4 flex items-center gap-2">
            <Icon name="account_balance" size={20} className="text-on-surface-variant" />
            收款账户信息
          </h3>
          <div className="space-y-4">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant mb-1">
                收款账户名称
              </span>
              <span className="font-medium text-primary">Aura 灵光集采商城</span>
            </div>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant mb-1">
                开户银行
              </span>
              <span className="font-medium text-primary">招商银行上海分行</span>
            </div>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant mb-1">
                银行账号
              </span>
              <div className="flex items-center gap-2">
                <span className="font-medium text-primary font-mono text-lg tracking-wider">
                  6222 8888 9999 1234
                </span>
                <button
                  className="text-on-surface-variant hover:text-primary transition-colors"
                  title="复制银行账号"
                  onClick={() => handleCopy('6222888899991234')}
                >
                  <Icon name="content_copy" size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：拖拽上传区域 */}
        <div className="flex flex-col">
          <h3 className="text-lg font-medium text-primary mb-4">上传转账截图</h3>
          <div
            className={`flex-grow border-2 border-dashed rounded-lg flex flex-col items-center justify-center p-8 transition-all cursor-pointer group min-h-[200px] ${
              dragOver
                ? 'border-primary bg-surface-container-low'
                : 'border-outline-variant hover:bg-surface-container-low hover:border-primary'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
          >
            {preview ? (
              <div className="flex flex-col items-center gap-3">
                <img src={preview} alt="预览" className="max-h-32 rounded-lg object-contain" />
                <p className="font-body-md text-body-md font-medium text-primary">{file?.name}</p>
                <p className="font-caption text-caption text-on-surface-variant">点击重新选择</p>
              </div>
            ) : file ? (
              <div className="flex flex-col items-center gap-3">
                <Icon name="description" size={40} className="text-primary" />
                <p className="font-body-md text-body-md font-medium text-primary">{file.name}</p>
                <p className="font-caption text-caption text-on-surface-variant">点击重新选择</p>
              </div>
            ) : (
              <>
                <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-on-primary transition-colors text-on-surface-variant">
                  <Icon name="upload" size={24} />
                </div>
                <p className="font-body-md text-body-md font-medium text-primary mb-1">
                  点击或拖拽文件至此处
                </p>
                <p className="font-caption text-caption text-on-surface-variant">
                  支持 JPG, PNG, PDF，最大 5MB
                </p>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              className="hidden"
              onChange={handleInputChange}
            />
          </div>

          {/* 提交按钮 */}
          {file && (
            <button
              onClick={handleSubmit}
              disabled={uploading}
              className="mt-4 w-full bg-primary text-on-primary font-medium text-sm py-3 px-6 rounded-lg hover:bg-inverse-surface transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? '上传中...' : '提交凭证'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
