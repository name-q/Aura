import React, { useState, useEffect } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Loading } from '../../../components/ui/Loading';
import { profileService } from '../../../services/profile';

interface EnterpriseInfo {
  id: string;
  name: string;
  status: string;
  balance?: string;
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

  useEffect(() => {
    profileService.getProfile().then((data) => {
      if (data) {
        setEnterprise(data.enterprise);
        setUserInfo({
          phone: data.phone,
          email: data.email,
          realName: data.realName,
        });
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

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

      {/* Qualification */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-label-sm text-label-sm text-primary">资质证照</h3>
          <span className="font-caption text-caption text-on-surface-variant">
            如需上传资质，请联系平台客服
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { name: '营业执照', icon: 'description' },
            { name: '税务登记证', icon: 'receipt_long' },
            { name: '开户许可证', icon: 'account_balance' },
          ].map((doc) => (
            <div
              key={doc.name}
              className="flex items-center gap-3 p-4 border border-dashed border-surface-variant rounded-lg"
            >
              <div className="w-10 h-10 bg-surface-container-low rounded flex items-center justify-center">
                <Icon name={doc.icon} size={20} className="text-on-surface-variant" />
              </div>
              <div>
                <p className="font-label-sm text-label-sm text-primary">{doc.name}</p>
                <p className="font-caption text-caption text-on-surface-variant">待上传</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Tips */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <div className="flex items-start gap-3">
          <Icon name="info" size={20} className="text-on-surface-variant mt-0.5" />
          <div>
            <p className="font-label-sm text-label-sm text-primary mb-1">温馨提示</p>
            <p className="font-caption text-caption text-on-surface-variant">
              企业信息由平台管理员维护。如需修改企业名称、上传资质证照或更新对公账户信息，请联系平台客服处理。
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
