import React, { useState, useRef } from 'react';
import { Landmark, Copy, Info, Upload, FileText, CloudUpload } from 'lucide-react';
import { toast } from '../../components/ui/Toast';
import api from '../../services/api';
import { useFinanceConfig } from '../../hooks/useFinanceConfig';

export interface VoucherUploadContentProps {
  orderId: string;
  orderNo: string;
  amount: string;
  /** 上传成功后的回调 */
  onSuccess?: () => void;
}

export default function VoucherUploadContent({
  orderId,
  orderNo,
  amount,
  onSuccess,
}: VoucherUploadContentProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { config: financeConfig, loading: financeLoading } = useFinanceConfig();

  const handleFileSelect = (selectedFile: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!validTypes.includes(selectedFile.type)) {
      toast.error('仅支持 JPG、PNG 或 PDF 格式');
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error('文件大小不能超过 10MB');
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
      toast.error('请先上传转账凭证');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (orderId) formData.append('orderId', orderId);
      if (orderNo) formData.append('orderNo', orderNo);

      await api.post('/client/orders/upload-voucher', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success('凭证上传成功');
      onSuccess?.();
    } catch (err: any) {
      toast.error(err?.message || '上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => toast.success('已复制'));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Transfer Details Card */}
      <div className="bg-surface-bright border border-surface-container-high rounded-xl p-6 flex flex-col gap-6">
        <div>
          <h3 className="font-['Manrope'] text-xl font-semibold text-primary mb-4 flex items-center gap-2">
            <Landmark size={24} className="text-primary" />
            收款方账户信息
          </h3>
          {/* 收款账户信息来自后台「财务配置」，未配置时不展示任何默认账号 */}
          {financeLoading ? (
            <div className="py-8 text-center text-sm text-on-surface-variant">加载中...</div>
          ) : financeConfig?.bankAccountName || financeConfig?.bankName || financeConfig?.bankAccountNo ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-surface-container-highest">
                <span className="text-sm font-medium text-on-surface-variant">账户名称</span>
                <span className="text-sm font-bold text-primary">
                  {financeConfig.bankAccountName || '-'}
                </span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-surface-container-highest">
                <span className="text-sm font-medium text-on-surface-variant">开户银行</span>
                <span className="text-sm font-bold text-primary">{financeConfig.bankName || '-'}</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-surface-container-highest">
                <span className="text-sm font-medium text-on-surface-variant">银行账号</span>
                {financeConfig.bankAccountNo ? (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-primary tracking-widest">
                      {financeConfig.bankAccountNo}
                    </span>
                    <Copy
                      size={14}
                      className="text-on-surface-variant cursor-pointer hover:text-primary transition-colors"
                      onClick={() => handleCopy(financeConfig.bankAccountNo.replace(/\s/g, ''))}
                    />
                  </div>
                ) : (
                  <span className="text-sm font-bold text-primary">-</span>
                )}
              </div>
            </div>
          ) : (
            <div className="py-4 text-sm text-on-surface-variant">
              暂无收款账户信息，请联系客服获取转账账号。
            </div>
          )}
        </div>

        {/* Order Info */}
        <div className="bg-surface-container-low rounded-lg p-4 flex flex-col gap-2 border border-surface-container-highest">
          <div className="flex justify-between items-center">
            <span className="text-xs text-on-surface-variant">订单编号</span>
            <span className="text-sm font-bold text-primary">{orderNo || '-'}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-on-surface-variant">转账金额</span>
            <span className="text-lg font-bold text-error">
              ¥{Number(amount).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-surface-container-highest flex items-start gap-2">
            <Info size={14} className="text-error mt-0.5 shrink-0" />
            <p className="text-xs text-on-surface-variant leading-relaxed">
              请务必在转账备注或附言中填写订单编号{' '}
              <strong className="text-primary">{orderNo}</strong>，以加速财务审核进度。
            </p>
          </div>
        </div>
      </div>

      {/* Upload Zone Card */}
      <div className="bg-surface-bright border border-surface-container-high rounded-xl p-6 flex flex-col gap-6">
        <h3 className="font-['Manrope'] text-xl font-semibold text-primary mb-2 flex items-center gap-2">
          <Upload size={24} className="text-primary" />
          上传凭证
        </h3>

        {/* Drag & Drop Area */}
        <div
          className={`flex-grow border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-8 cursor-pointer group transition-all min-h-[200px] ${
            dragOver
              ? 'border-primary bg-surface-container-low'
              : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low hover:border-outline'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
        >
          {preview ? (
            <div className="flex flex-col items-center gap-3">
              <img src={preview} alt="预览" className="max-h-40 rounded-lg object-contain" />
              <p className="text-sm font-medium text-primary">{file?.name}</p>
              <p className="text-xs text-on-surface-variant">点击重新选择</p>
            </div>
          ) : file ? (
            <div className="flex flex-col items-center gap-3">
              <FileText size={36} className="text-primary" />
              <p className="text-sm font-medium text-primary">{file.name}</p>
              <p className="text-xs text-on-surface-variant">点击重新选择</p>
            </div>
          ) : (
            <>
              <CloudUpload size={36} className="text-on-surface-variant group-hover:text-primary transition-colors mb-4" />
              <p className="text-sm font-medium text-primary text-center mb-1">
                点击上传或将文件拖拽至此
              </p>
              <p className="text-xs text-on-surface-variant text-center">
                支持 JPG, PNG 或 PDF 格式 (最大 10MB)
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

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          disabled={!file || uploading}
          className="w-full bg-primary text-on-primary font-medium text-sm py-3 px-6 rounded-lg hover:bg-inverse-surface transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uploading ? '上传中...' : '提交凭证'}
        </button>
      </div>
    </div>
  );
}
