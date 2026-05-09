import React from 'react';
import { Icon } from '../../../components/ui/Icon';

const CompanyPage: React.FC = () => {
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
            <h3 className="font-h3 text-h3 text-primary">深圳市灵光科技有限公司</h3>
            <p className="font-caption text-caption text-on-surface-variant">企业认证已通过</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <InfoItem label="统一社会信用代码" value="91440300MA5EXAMPLE" />
          <InfoItem label="法定代表人" value="张三" />
          <InfoItem label="注册资本" value="500万人民币" />
          <InfoItem label="成立日期" value="2020-03-15" />
          <InfoItem label="企业类型" value="有限责任公司" />
          <InfoItem label="经营状态" value="存续" />
          <InfoItem label="注册地址" value="深圳市南山区科技园南区深圳湾创业投资大厦" />
          <InfoItem label="经营范围" value="技术开发、技术咨询、技术服务..." />
        </div>
      </section>

      {/* Contact Info */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <h3 className="font-label-sm text-label-sm text-primary mb-4">联系信息</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <InfoItem label="联系人" value="张三" />
          <InfoItem label="联系电话" value="138 8888 8888" />
          <InfoItem label="企业邮箱" value="admin@lingguang.com" />
          <InfoItem label="办公地址" value="深圳市南山区科技园南区" />
        </div>
      </section>

      {/* Qualification */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <h3 className="font-label-sm text-label-sm text-primary mb-4">资质证照</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { name: '营业执照', status: '已上传' },
            { name: '税务登记证', status: '已上传' },
            { name: '开户许可证', status: '已上传' },
          ].map((doc) => (
            <div
              key={doc.name}
              className="flex items-center gap-3 p-4 border border-surface-variant rounded-lg"
            >
              <div className="w-10 h-10 bg-surface-container-low rounded flex items-center justify-center">
                <Icon name="description" size={20} className="text-on-surface-variant" />
              </div>
              <div>
                <p className="font-label-sm text-label-sm text-primary">{doc.name}</p>
                <p className="font-caption text-caption text-green-600">{doc.status}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Account Info */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <h3 className="font-label-sm text-label-sm text-primary mb-4">对公账户</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <InfoItem label="开户银行" value="招商银行深圳南山支行" />
          <InfoItem label="银行账号" value="7559 **** **** 8821" />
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
