import React, { useState, useEffect } from 'react';
import { getErrorMessage } from '../../../services/api';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Loading } from '../../../components/ui/Loading';
import { toast } from '../../../components/ui/Toast';
import { useUserStore } from '../../../stores/user';
import { profileService, type ProfileData } from '../../../services/profile';

const ProfilePage: React.FC = () => {
  const { user, setUser } = useUserStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [formData, setFormData] = useState({
    realName: '',
    phone: '',
    email: '',
  });

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const data = await profileService.getProfile();
        if (data) {
          setProfile(data);
          setFormData({
            realName: data.realName || '',
            phone: data.phone || '',
            email: data.email || '',
          });
        }
      } catch (err) {
        toast.error(getErrorMessage(err, '获取个人资料失败'));
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await profileService.updateProfile(formData);
      if (updated) {
        setProfile(updated);
        // 同步更新 user store
        if (user) {
          setUser({
            ...user,
            nickname: updated.realName || user.nickname,
            phone: updated.phone || user.phone,
            email: updated.email || user.email,
          });
        }
        toast.success('资料已保存');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, '保存失败'));
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return <Loading fullscreen />;
  }

  const displayName = profile?.realName || user?.nickname || '用户';
  const displayPhone = profile?.phone || user?.phone || '未设置';

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Profile Header */}
      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg flex items-center gap-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-surface-container flex items-center justify-center text-3xl font-bold text-primary overflow-hidden border border-surface-variant">
            {profile?.avatar ? (
              <img src={profile.avatar} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              <span>{displayName.charAt(0)}</span>
            )}
          </div>
          <button className="absolute bottom-0 right-0 w-8 h-8 bg-primary text-on-primary rounded-full flex items-center justify-center shadow-sm">
            <Icon name="photo_camera" size={16} />
          </button>
        </div>
        <div>
          <h1 className="font-h2 text-h2 text-primary mb-2">{displayName}</h1>
          <p className="font-body-md text-body-md text-on-surface-variant flex items-center gap-2">
            <Icon name="smartphone" size={18} />
            {displayPhone}
          </p>
          {profile?.enterprise && (
            <p className="font-caption text-caption text-on-surface-variant mt-1 flex items-center gap-2">
              <Icon name="business" size={16} />
              {profile.enterprise.name}
            </p>
          )}
        </div>
      </section>

      {/* Edit Form */}
      <section className="bg-surface-container-lowest p-8 border border-surface-variant rounded-lg">
        <h2 className="font-h3 text-h3 text-primary mb-6">基本信息</h2>
        <form className="space-y-6 max-w-lg" onSubmit={handleSave}>
          <div className="flex flex-col gap-unit">
            <label className="font-label-sm text-label-sm text-on-surface">真实姓名</label>
            <input
              className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
              value={formData.realName}
              onChange={(e) => handleChange('realName', e.target.value)}
              placeholder="请输入真实姓名"
            />
          </div>
          <div className="flex flex-col gap-unit">
            <label className="font-label-sm text-label-sm text-on-surface">手机号</label>
            <input
              className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
              value={formData.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="请输入手机号"
            />
          </div>
          <div className="flex flex-col gap-unit">
            <label className="font-label-sm text-label-sm text-on-surface">邮箱</label>
            <input
              className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="请输入邮箱"
            />
          </div>
          <div className="flex flex-col gap-unit">
            <label className="font-label-sm text-label-sm text-on-surface">所属企业</label>
            <input
              className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface-variant cursor-not-allowed"
              value={profile?.enterprise?.name || '未关联企业'}
              disabled
            />
            <span className="font-caption text-caption text-on-surface-variant">企业信息不可修改</span>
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
