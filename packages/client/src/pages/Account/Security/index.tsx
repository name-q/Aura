import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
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
  const logout = useUserStore((state) => state.logout);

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

  // 更换手机弹窗
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [phoneForm, setPhoneForm] = useState({ phone: '', password: '' });
  const [phoneSubmitting, setPhoneSubmitting] = useState(false);

  // 更换邮箱弹窗
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailForm, setEmailForm] = useState({ email: '', password: '' });
  const [emailSubmitting, setEmailSubmitting] = useState(false);

  // 退出登录确认弹窗
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  useEffect(() => {
    profileService.getProfile().then((data) => {
      if (data) {
        setPhone(data.phone || '');
        setEmail(data.email || '');
      }
    }).catch(() => {});
  }, []);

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

  const handlePhoneSubmit = async () => {
    if (!phoneForm.phone) {
      toast.warning('请输入新手机号');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(phoneForm.phone)) {
      toast.warning('手机号格式不正确');
      return;
    }
    if (!phoneForm.password) {
      toast.warning('请输入密码验证身份');
      return;
    }
    setPhoneSubmitting(true);
    try {
      await api.put('/client/user/phone', phoneForm);
      toast.success('手机号更换成功');
      setPhone(phoneForm.phone);
      setPhoneModalOpen(false);
      setPhoneForm({ phone: '', password: '' });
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

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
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
            onClick={() => setPhoneModalOpen(true)}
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
      <section className="bg-surface-container-lowest p-6 border border-red-200 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center">
              <LogOut size={20} className="text-red-500" />
            </div>
            <div>
              <h3 className="font-label-sm text-label-sm text-red-600">退出登录</h3>
              <p className="font-caption text-caption text-on-surface-variant">
                退出当前账号，需要重新登录才能使用
              </p>
            </div>
          </div>
          <button
            onClick={() => setLogoutModalOpen(true)}
            className="px-4 py-2 bg-red-500 text-white rounded font-label-sm text-label-sm hover:bg-red-600 transition-colors"
          >
            退出登录
          </button>
        </div>
      </section>

      {/* Phone Change Modal */}
      <Modal
        open={phoneModalOpen}
        onClose={() => setPhoneModalOpen(false)}
        title="更换手机号"
      >
        <div className="flex flex-col gap-4 p-2">
          <Input
            label="新手机号"
            value={phoneForm.phone}
            onChange={(e) => setPhoneForm({ ...phoneForm, phone: e.target.value })}
            placeholder="请输入新手机号"
          />
          <Input
            label="登录密码"
            type="password"
            value={phoneForm.password}
            onChange={(e) => setPhoneForm({ ...phoneForm, password: e.target.value })}
            placeholder="请输入密码验证身份"
          />
          <div className="flex gap-3 mt-2 justify-end">
            <Button variant="outline" onClick={() => setPhoneModalOpen(false)}>取消</Button>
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
            placeholder="请输入新邮箱地址"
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

      {/* Logout Confirmation Modal */}
      <Modal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="确认退出"
      >
        <div className="flex flex-col gap-4 p-2">
          <p className="text-on-surface-variant">确定要退出登录吗？退出后需要重新登录才能继续使用。</p>
          <div className="flex gap-3 mt-2 justify-end">
            <Button variant="outline" onClick={() => setLogoutModalOpen(false)}>取消</Button>
            <Button
              onClick={handleLogout}
              className="!bg-red-500 hover:!bg-red-600 !border-red-500"
            >
              确认退出
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SecurityPage;
