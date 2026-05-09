import React, { useState } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { useUserStore } from '../../../stores/user';

const ProfilePage: React.FC = () => {
  const { user, setUser } = useUserStore();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    nickname: user?.nickname || '',
    phone: user?.phone || '',
    email: user?.email || '',
    company: user?.company || '',
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (user) {
      setUser({ ...user, ...formData });
    }
    setSaving(false);
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Profile Header */}
      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg flex items-center gap-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-surface-container flex items-center justify-center text-3xl font-bold text-primary overflow-hidden border border-surface-variant">
            {user?.avatar ? (
              <img src={user.avatar} alt={user?.nickname} className="w-full h-full object-cover" />
            ) : (
              <span>{user?.nickname?.charAt(0) || 'U'}</span>
            )}
          </div>
          <button className="absolute bottom-0 right-0 w-8 h-8 bg-primary text-on-primary rounded-full flex items-center justify-center shadow-sm">
            <Icon name="photo_camera" size={16} />
          </button>
        </div>
        <div>
          <h1 className="font-h2 text-h2 text-primary mb-2">{user?.nickname || '用户'}</h1>
          <p className="font-body-md text-body-md text-on-surface-variant flex items-center gap-2">
            <Icon name="smartphone" size={18} />
            {user?.phone || '未设置'}
          </p>
        </div>
      </section>

      {/* Edit Form */}
      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
        <h2 className="font-h3 text-h3 text-primary mb-6">基本信息</h2>
        <form className="space-y-6 max-w-lg" onSubmit={handleSave}>
          <div className="flex flex-col gap-unit">
            <label className="font-label-sm text-label-sm text-on-surface">昵称</label>
            <input
              className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
              value={formData.nickname}
              onChange={(e) => handleChange('nickname', e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-unit">
            <label className="font-label-sm text-label-sm text-on-surface">手机号</label>
            <input
              className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
              value={formData.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-unit">
            <label className="font-label-sm text-label-sm text-on-surface">邮箱</label>
            <input
              className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-unit">
            <label className="font-label-sm text-label-sm text-on-surface">企业名称</label>
            <input
              className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
              value={formData.company}
              onChange={(e) => handleChange('company', e.target.value)}
            />
          </div>
          <div className="pt-4">
            <Button variant="primary" loading={saving} type="submit">
              保存修改
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default ProfilePage;
