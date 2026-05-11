import React, { useState } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';

const SecurityPage: React.FC = () => {
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Mock submit
    alert('密码修改成功');
    setShowPasswordForm(false);
    setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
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
          <form onSubmit={handleSubmit} className="mt-6 pt-6 border-t border-surface-variant max-w-md">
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
                <Button type="submit">确认修改</Button>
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
                已绑定: 138****8888
              </p>
            </div>
          </div>
          <button className="px-4 py-2 border border-surface-variant rounded font-label-sm text-label-sm text-primary hover:bg-surface-container-low transition-colors">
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
                已绑定: zhangsan@company.com
              </p>
            </div>
          </div>
          <button className="px-4 py-2 border border-surface-variant rounded font-label-sm text-label-sm text-primary hover:bg-surface-container-low transition-colors">
            更换邮箱
          </button>
        </div>
      </section>

      {/* Login History */}
      <section className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg">
        <h3 className="font-label-sm text-label-sm text-primary mb-4">最近登录记录</h3>
        <div className="divide-y divide-surface-variant">
          {[
            { time: '2026-01-15 14:30', device: 'Chrome / macOS', ip: '192.168.1.***', location: '深圳' },
            { time: '2026-01-14 09:15', device: 'Safari / iOS', ip: '10.0.0.***', location: '深圳' },
            { time: '2026-01-12 18:45', device: 'Chrome / Windows', ip: '172.16.0.***', location: '广州' },
          ].map((record, i) => (
            <div key={i} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-4">
                <Icon name="devices" size={18} className="text-on-surface-variant" />
                <div>
                  <p className="font-label-sm text-label-sm text-primary">{record.device}</p>
                  <p className="font-caption text-caption text-on-surface-variant">{record.time}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-caption text-caption text-on-surface-variant">{record.ip}</p>
                <p className="font-caption text-caption text-on-surface-variant">{record.location}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default SecurityPage;
