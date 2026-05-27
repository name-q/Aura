import { useNavigate } from 'react-router-dom';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { toast } from '../../../components/ui/Toast';
import api from '../../../services/api';
import { profileService } from '../../../services/profile';
import { useUserStore } from '../../../stores/user';

const SecurityPage: React.FC = () => {
  const navigate = useNavigate();
  const logout = useUserStore((s) => s.logout);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // 用户信息
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [smsEnabled, setSmsEnabled] = useState(false);

  // 更换手机弹窗
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [phoneForm, setPhoneForm] = useState({ phone: '', code: '' });
  const [phoneSubmitting, setPhoneSubmitting] = useState(false);
  const [phoneCountdown, setPhoneCountdown] = useState(0);
  const [phoneSending, setPhoneSending] = useState(false);
  const phoneTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 更换邮箱弹窗
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailForm, setEmailForm] = useState({ email: '', password: '' });
  const [emailSubmitting, setEmailSubmitting] = useState(false);

  useEffect(() => {
    profileService.getProfile().then((data) => {
      if (data) {
        setPhone(data.phone || '');
        setEmail(data.email || '');
      }
    }).catch(() => {});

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

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      toast.warning('请填写所有密码字段');
      return;
    }
    if (formData.newPassword.length < 8) {
      toast.warning('新密码至少需要8位');
      return;
    }
    if (formData.newPassword !== formData.confirmPassword) {
      toast.error('两次输入的新密码不一致');
      return;
    }
    setSubmitting(true);
    try {
      await api.put('/client/user/password', {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });
      toast.success('密码修改成功');
      setShowPasswordForm(false);
      setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      toast.error(err?.message || '密码修改失败');
    } finally {
      setSubmitting(false);
    }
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
      setPhone(phoneForm.phone);
      setPhoneModalOpen(false);
      setPhoneForm({ phone: '', code: '' });
      setPhoneCountdown(0);
    } catch (err: any) {
      toast.error(err?.message || '更换手机号失败');
    } finally {
      setPhoneSubmitting(false);
    }
  };

  const handleEmailSubmit = async () => {
    if (!emailForm.email) {
      toast.warning('请输入新邮箱');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailForm.email)) {
      toast.warning('邮箱格式不正确');
      return;
    }
    if (!emailForm.password) {
      toast.warning('请输入密码验证身份');
      return;
    }
    setEmailSubmitting(true);
    try {
      await api.put('/client/user/email', emailForm);
      toast.success('邮箱更换成功');
      setEmail(emailForm.email);
      setEmailModalOpen(false);
      setEmailForm({ email: '', password: '' });
    } catch (err: any) {
      toast.error(err?.message || '更换邮箱失败');
    } finally {
      setEmailSubmitting(false);
    }
  };

  const maskPhone = (p: string) => {
    if (!p || p.length < 11) return p || '未绑定';
    return p.slice(0, 3) + '****' + p.slice(7);
  };

  const maskEmail = (e: string) => {
    if (!e) return '未绑定';
    const [name, domain] = e.split('@');
    if (!domain) return e;
    const masked = name.length > 2 ? name.slice(0, 2) + '***' : name + '***';
    return masked + '@' + domain;
  };

  const handleOpenPhoneModal = () => {
    if (!smsEnabled) {
      toast.warning('短信服务未开启，暂时无法更换手机号');
      return;
    }
    setPhoneModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-stack-md">
      {/* Header */}
      <h2 className="font-h3 text-h3 text-primary">安全设置</h2>

      {/* Password Section */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Icon name="lock" size={20} className="text-primary" />
            </div>
            <div>
              <h3 className="font-label-sm text-label-sm text-primary">登录密码</h3>
              <p className="font-caption text-caption text-on-surface-variant">
                定期修改密码可以保护账户安全
              </p>
            </div>
          </div>
          {!showPasswordForm && (
            <button
              onClick={() => setShowPasswordForm(true)}
              className="px-4 py-2 border border-surface-variant rounded font-label-sm text-label-sm text-primary hover:bg-surface-container-low transition-colors"
            >
              修改密码
            </button>
          )}
        </div>

        {showPasswordForm && (
          <form onSubmit={handlePasswordSubmit} className="mt-6 pt-6 border-t border-surface-variant max-w-md">
            <div className="flex flex-col gap-4">
              <Input
                label="当前密码"
                type="password"
                value={formData.currentPassword}
                onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                placeholder="请输入当前密码"
              />
              <Input
                label="新密码"
                type="password"
                value={formData.newPassword}
                onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                placeholder="请输入新密码（至少8位）"
              />
              <Input
                label="确认新密码"
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="请再次输入新密码"
              />
              <div className="flex gap-3 mt-2">
                <Button type="submit" loading={submitting}>确认修改</Button>
                <Button variant="outline" type="button" onClick={() => setShowPasswordForm(false)}>
                  取消
                </Button>
              </div>
            </div>
          </form>
        )}
      </section>

      {/* Phone Section */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Icon name="phone_android" size={20} className="text-primary" />
            </div>
            <div>
              <h3 className="font-label-sm text-label-sm text-primary">手机号码</h3>
              <p className="font-caption text-caption text-on-surface-variant">
                {phone ? `已绑定: ${maskPhone(phone)}` : '未绑定手机号'}
              </p>
            </div>
          </div>
          <button
            onClick={handleOpenPhoneModal}
            className="px-4 py-2 border border-surface-variant rounded font-label-sm text-label-sm text-primary hover:bg-surface-container-low transition-colors"
          >
            更换手机
          </button>
        </div>
      </section>

      {/* Email Section */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Icon name="mail" size={20} className="text-primary" />
            </div>
            <div>
              <h3 className="font-label-sm text-label-sm text-primary">邮箱地址</h3>
              <p className="font-caption text-caption text-on-surface-variant">
                {email ? `已绑定: ${maskEmail(email)}` : '未绑定邮箱'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setEmailModalOpen(true)}
            className="px-4 py-2 border border-surface-variant rounded font-label-sm text-label-sm text-primary hover:bg-surface-container-low transition-colors"
          >
            更换邮箱
          </button>
        </div>
      </section>


      {/* Logout Section */}
      <section className="bg-surface-container-lowest p-6 border border-error/20 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-error/10 rounded-full flex items-center justify-center">
              <Icon name="log-out" size={20} className="text-error" />
            </div>
            <div>
              <h3 className="font-label-sm text-label-sm text-primary">退出登录</h3>
              <p className="font-caption text-caption text-on-surface-variant">
                退出当前账号，需要重新登录才能继续使用
              </p>
            </div>
          </div>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="px-4 py-2 border border-error/30 rounded font-label-sm text-label-sm text-error hover:bg-error/5 transition-colors"
          >
            退出登录
          </button>
        </div>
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

      {/* Email Change Modal */}
      <Modal
        open={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        title="更换邮箱"
      >
        <div className="flex flex-col gap-4 p-2">
          <Input
            label="新邮箱"
            value={emailForm.email}
            onChange={(e) => setEmailForm({ ...emailForm, email: e.target.value })}
            placeholder="请输入新邮箱"
          />
          <Input
            label="登录密码"
            type="password"
            value={emailForm.password}
            onChange={(e) => setEmailForm({ ...emailForm, password: e.target.value })}
            placeholder="请输入密码验证身份"
          />
          <div className="flex gap-3 mt-2 justify-end">
            <Button variant="outline" onClick={() => setEmailModalOpen(false)}>取消</Button>
            <Button loading={emailSubmitting} onClick={handleEmailSubmit}>确认更换</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SecurityPage;
