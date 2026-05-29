import React, { useState, useEffect, useRef } from 'react';
import { Upload, X, ZoomIn } from 'lucide-react';
import { Icon } from '../../../components/ui/Icon';
import { Loading } from '../../../components/ui/Loading';
import { toast } from '../../../components/ui/Toast';
import { profileService } from '../../../services/profile';
import api from '../../../services/api';

interface EnterpriseInfo {
  id: string;
  name: string;
  status: string;
  balance?: string;
  licenseImage?: string | null;
}

const statusMap: Record<string, { label: string; color: string }> = {
  PENDING: { label: '待审核', color: 'text-yellow-600' },
  APPROVED: { label: '已认证', color: 'text-green-600' },
  REJECTED: { label: '已驳回', color: 'text-red-600' },
  DISABLED: { label: '已禁用', color: 'text-gray-500' },
};

const CompanyPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [enterprise, setEnterprise] = useState<EnterpriseInfo | null>(null);
  const [userInfo, setUserInfo] = useState<{ phone: string | null; email: string | null; realName: string | null }>({
    phone: null,
    email: null,
    realName: null,
  });
  const [uploading, setUploading] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchProfile = async () => {
    try {
      const data = await profileService.getProfile();
      if (data) {
        setEnterprise(data.enterprise as EnterpriseInfo | null);
        setUserInfo({
          phone: data.phone,
          email: data.email,
          realName: data.realName,
        });
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('请上传图片文件');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('图片大小不能超过 5MB');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await api.put('/client/enterprise/license-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('上传成功');
      await fetchProfile();
    } catch {
      toast.error('上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  if (loading) {
    return <Loading fullscreen />;
  }

  const statusInfo = statusMap[enterprise?.status || ''] || { label: '未知', color: 'text-gray-500' };

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Header */}
      <h2 className="font-h3 text-h3 text-primary">企业档案</h2>

      {/* Company Basic Info */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-14 h-14 bg-primary/10 rounded-lg flex items-center justify-center">
            <Icon name="business" size={28} className="text-primary" />
          </div>
          <div>
            <h3 className="font-h3 text-h3 text-primary">{enterprise?.name || '未设置企业名称'}</h3>
            <p className={`font-caption text-caption ${statusInfo.color}`}>
              {statusInfo.label}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <InfoItem label="企业名称" value={enterprise?.name || '—'} />
          <InfoItem label="认证状态" value={statusInfo.label} />
          <InfoItem label="联系人" value={userInfo.realName || '—'} />
          <InfoItem label="联系电话" value={userInfo.phone || '—'} />
          <InfoItem label="企业邮箱" value={userInfo.email || '—'} />
          <InfoItem label="企业ID" value={enterprise?.id || '—'} />
        </div>
      </section>

      {/* Qualification - License Image */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-label-sm text-label-sm text-primary">资质证照</h3>
        </div>

        {enterprise?.licenseImage ? (
          /* Has license image - show preview */
          <div className="relative group w-full max-w-[320px]">
            <div
              className="relative rounded-lg overflow-hidden border border-surface-variant cursor-pointer"
              onClick={() => setPreviewVisible(true)}
            >
              <img
                src={enterprise.licenseImage}
                alt="营业执照"
                className="w-full h-[180px] sm:h-[200px] object-contain bg-white"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                <ZoomIn className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
            <p className="font-caption text-caption text-on-surface-variant mt-2">营业执照</p>
          </div>
        ) : (
          /* No license image - show upload area */
          <div className="w-full max-w-[320px]">
            <div
              className="w-full border-2 border-dashed border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              role="button"
              tabIndex={0}
              aria-label="上传营业执照"
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
            >
              {uploading ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <span className="font-body-sm text-body-sm text-on-surface-variant">上传中...</span>
                </div>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-outline mb-2" />
                  <span className="font-body-sm text-body-sm text-on-surface-variant text-center">
                    点击或拖拽上传营业执照
                  </span>
                  <span className="font-caption text-caption text-outline mt-1">
                    支持 JPG、PNG，不超过 5MB
                  </span>
                </>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
        )}
      </section>

      {/* License Preview Modal */}
      {previewVisible && enterprise?.licenseImage && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreviewVisible(false)}
        >
          <div className="relative max-w-[90vw] max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <img
              src={enterprise.licenseImage}
              alt="营业执照大图"
              className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
            <button
              className="absolute top-2 right-2 w-8 h-8 bg-black/50 text-white rounded-full flex items-center justify-center hover:bg-black/70 transition-colors"
              onClick={() => setPreviewVisible(false)}
              aria-label="关闭预览"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Tips */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <div className="flex items-start gap-3">
          <Icon name="info" size={20} className="text-on-surface-variant mt-0.5" />
          <div>
            <p className="font-label-sm text-label-sm text-primary mb-1">温馨提示</p>
            <p className="font-caption text-caption text-on-surface-variant">
              企业信息由平台管理员维护。如需修改企业名称或更新对公账户信息，请联系平台客服处理。
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

const InfoItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <span className="font-caption text-caption text-on-surface-variant block mb-1">{label}</span>
    <span className="font-body-md text-body-md text-primary">{value}</span>
  </div>
);

export default CompanyPage;
