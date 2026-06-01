import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getErrorMessage } from '../../../services/api';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Loading } from '../../../components/ui/Loading';
import { toast } from '../../../components/ui/Toast';
import { useUserStore } from '../../../stores/user';
import { profileService, type ProfileData } from '../../../services/profile';
import api from '../../../services/api';

const ProfilePage: React.FC = () => {
  const { user, setUser } = useUserStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [formData, setFormData] = useState({
    realName: '',
    email: '',
  });

  // SMS 是否启用
  const [smsEnabled, setSmsEnabled] = useState(false);

  // 更换手机弹窗
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [phoneForm, setPhoneForm] = useState({ phone: '', code: '' });
  const [phoneSubmitting, setPhoneSubmitting] = useState(false);
  const [phoneCountdown, setPhoneCountdown] = useState(0);
  const [phoneSending, setPhoneSending] = useState(false);
  const phoneTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 头像上传
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.warning('图片大小不能超过 5MB');
      return;
    }
    setAvatarUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes: any = await api.post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const avatarUrl = uploadRes?.url;
      if (!avatarUrl) throw new Error('上传失败');
      // 更新 profile
      const updated = await profileService.updateProfile({ avatar: avatarUrl });
      if (updated) {
        setProfile(updated);
        if (user) {
          setUser({ ...user, avatar: avatarUrl });
        }
        toast.success('头像已更新');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, '头像上传失败'));
    } finally {
      setAvatarUploading(false);
      // 清空 input 以便重复选择同一文件
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const data = await profileService.getProfile();
        if (data) {
          setProfile(data);
          setFormData({
            realName: data.realName || '',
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

    // 获取 SMS 是否启用
    api.get('/client/auth/login-methods')
      .then((res: any) => {
        setSmsEnabled(res?.sms === true);
      })
      .catch(() => setSmsEnabled(false));
  }, []);

  // 手机验证码倒计时
  useEffect(() => {
    if (phoneCountdown > 0) {
      phoneTimerRef.current = setInterval(() => {
        setPhoneCountdown((prev) => {
          if (prev <= 1) {
            if (phoneTimerRef.current) clearInterval(phoneTimerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (phoneTimerRef.current) clearInterval(phoneTimerRef.current);
    };
  }, [phoneCountdown]);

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

  // 手机号脱敏
  const maskPhone = (p: string) => {
    if (!p || p.length < 11) return p || '未设置';
    return p.slice(0, 3) + '****' + p.slice(7);
  };

  // 打开更换手机弹窗
  const handleOpenPhoneModal = () => {
    if (!smsEnabled) {
      toast.warning('短信服务未开启，暂时无法更换手机号');
      return;
    }
    setPhoneModalOpen(true);
  };

  // 发送换绑手机验证码
  const handleSendPhoneCode = useCallback(async () => {
    if (!phoneForm.phone) {
      toast.warning('请输入新手机号');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(phoneForm.phone)) {
      toast.warning('手机号格式不正确');
      return;
    }
    if (phoneCountdown > 0 || phoneSending) return;

    setPhoneSending(true);
    try {
      await api.post('/client/user/phone/send-code', { phone: phoneForm.phone });
      toast.success('验证码已发送');
      setPhoneCountdown(60);
    } catch (err: any) {
      toast.error(err?.message || '发送失败');
    } finally {
      setPhoneSending(false);
    }
  }, [phoneForm.phone, phoneCountdown, phoneSending]);

  // 确认更换手机号
  const handlePhoneSubmit = async () => {
    if (!phoneForm.phone) {
      toast.warning('请输入新手机号');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(phoneForm.phone)) {
      toast.warning('手机号格式不正确');
      return;
    }
    if (!phoneForm.code) {
      toast.warning('请输入验证码');
      return;
    }
    if (phoneForm.code.length !== 6) {
      toast.warning('验证码为6位数字');
      return;
    }
    setPhoneSubmitting(true);
    try {
      await api.put('/client/user/phone', {
        phone: phoneForm.phone,
        code: phoneForm.code,
      });
      toast.success('手机号更换成功');
      // 更新本地状态
      const newPhone = phoneForm.phone;
      setProfile((prev) => prev ? { ...prev, phone: newPhone } : prev);
      if (user) {
        setUser({ ...user, phone: newPhone });
      }
      setPhoneModalOpen(false);
      setPhoneForm({ phone: '', code: '' });
      setPhoneCountdown(0);
    } catch (err: any) {
      toast.error(err?.message || '更换手机号失败');
    } finally {
      setPhoneSubmitting(false);
    }
  };

  if (loading) {
    return <Loading fullscreen />;
  }

  const displayName = profile?.realName || user?.nickname || '用户';
  const displayPhone = profile?.phone || user?.phone || '';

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
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={handleAvatarChange}
          />
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            disabled={avatarUploading}
            className="absolute bottom-0 right-0 w-8 h-8 bg-primary text-on-primary rounded-full flex items-center justify-center shadow-sm hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {avatarUploading ? (
              <span className="w-4 h-4 border-2 border-on-primary border-t-transparent rounded-full animate-spin" />
            ) : (
              <Icon name="photo_camera" size={16} />
            )}
          </button>
        </div>
        <div>
          <h1 className="font-h2 text-h2 text-primary mb-2">{displayName}</h1>
          <p className="font-body-md text-body-md text-on-surface-variant flex items-center gap-2">
            <Icon name="smartphone" size={18} />
            {displayPhone ? maskPhone(displayPhone) : '未设置'}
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
            <div className="flex items-center gap-3">
              <input
                className="flex-grow h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface-variant cursor-not-allowed"
                value={displayPhone ? maskPhone(displayPhone) : '未设置'}
                disabled
                readOnly
              />
              <button
                type="button"
                onClick={handleOpenPhoneModal}
                className="h-[48px] px-4 border border-primary rounded-lg font-label-sm text-label-sm text-primary hover:bg-primary/5 transition-colors whitespace-nowrap"
              >
                更换
              </button>
            </div>
            <span className="font-caption text-caption text-on-surface-variant">
              手机号需通过短信验证码验证后更换
            </span>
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

      {/* Phone Change Modal - SMS Verification */}
      <Modal
        open={phoneModalOpen}
        onClose={() => {
          setPhoneModalOpen(false);
          setPhoneForm({ phone: '', code: '' });
          setPhoneCountdown(0);
        }}
        title="更换手机号"
      >
        <div className="flex flex-col gap-4 p-2">
          <p className="font-caption text-caption text-on-surface-variant">
            输入新手机号并通过短信验证码验证后即可更换
          </p>
          <Input
            label="新手机号"
            value={phoneForm.phone}
            onChange={(e) => setPhoneForm({ ...phoneForm, phone: e.target.value })}
            placeholder="请输入新手机号"
          />
          <div>
            <label className="block font-label-sm text-label-sm text-on-surface mb-2">
              短信验证码
            </label>
            <div className="flex gap-3">
              <input
                className="flex-grow h-[44px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline/60"
                placeholder="请输入6位验证码"
                type="text"
                maxLength={6}
                value={phoneForm.code}
                onChange={(e) => setPhoneForm({ ...phoneForm, code: e.target.value.replace(/\D/g, '') })}
              />
              <button
                className={`h-[44px] px-4 border rounded-lg font-label-sm text-label-sm whitespace-nowrap transition-colors ${
                  phoneCountdown > 0 || phoneSending
                    ? 'border-outline-variant text-on-surface-variant cursor-not-allowed opacity-60'
                    : 'border-primary text-primary hover:bg-primary/5 cursor-pointer'
                }`}
                type="button"
                disabled={phoneCountdown > 0 || phoneSending}
                onClick={handleSendPhoneCode}
              >
                {phoneSending
                  ? '发送中...'
                  : phoneCountdown > 0
                    ? `${phoneCountdown}s`
                    : '获取验证码'}
              </button>
            </div>
          </div>
          <div className="flex gap-3 mt-2 justify-end">
            <Button variant="outline" onClick={() => {
              setPhoneModalOpen(false);
              setPhoneForm({ phone: '', code: '' });
              setPhoneCountdown(0);
            }}>取消</Button>
            <Button loading={phoneSubmitting} onClick={handlePhoneSubmit}>确认更换</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ProfilePage;
