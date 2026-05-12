import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { toast } from '../../components/ui/Toast';
import { useUserStore } from '../../stores/user';

type LoginTab = 'phone' | 'password';

const Login: React.FC = () => {
  const [activeTab, setActiveTab] = useState<LoginTab>('password');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const login = useUserStore((s) => s.login);

  // 如果是被 401 踢出来的，显示提示
  React.useEffect(() => {
    if (searchParams.get('expired') === '1') {
      toast.warning('登录已过期，请重新登录');
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (activeTab === 'phone') {
      toast.warning('手机验证码登录暂未开放');
      return;
    }

    if (!phone.trim()) {
      toast.error('请输入手机号');
      return;
    }
    if (!password.trim()) {
      toast.error('请输入密码');
      return;
    }

    setLoading(true);
    try {
      await login({ phone: phone.trim(), password });
      toast.success('登录成功');
      navigate('/', { replace: true });
    } catch (err: any) {
      const message = err?.message || err?.msg || '登录失败，请重试';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex-grow flex items-center justify-center pt-24 pb-16 px-6">
      <div className="w-full max-w-md bg-surface-container-lowest p-8 md:p-10 border border-surface-variant rounded-lg shadow-[0px_10px_30px_rgba(0,0,0,0.04)]">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="font-h2 text-h2 text-primary mb-2">欢迎回来</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            登录以继续访问 Aura (灵光) 商城。
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-surface-variant mb-8 relative">
          <button
            className={`flex-1 pb-3 text-center font-label-sm text-label-sm transition-colors ${
              activeTab === 'phone'
                ? 'text-primary border-b-2 border-primary'
                : 'text-on-surface-variant hover:text-primary'
            }`}
            onClick={() => setActiveTab('phone')}
            type="button"
          >
            手机登录
          </button>
          <button
            className={`flex-1 pb-3 text-center font-label-sm text-label-sm transition-colors ${
              activeTab === 'password'
                ? 'text-primary border-b-2 border-primary'
                : 'text-on-surface-variant hover:text-primary'
            }`}
            onClick={() => setActiveTab('password')}
            type="button"
          >
            密码登录
          </button>
        </div>

        {/* Form */}
        <form className="space-y-6" onSubmit={handleSubmit}>
          {activeTab === 'phone' ? (
            <div className="space-y-4">
              {/* Phone Number */}
              <div>
                <label
                  className="block font-label-sm text-label-sm text-on-surface mb-2"
                  htmlFor="phone"
                >
                  手机号码
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-on-surface-variant font-body-md text-body-md">
                    +86
                  </span>
                  <input
                    className="w-full pl-14 pr-4 py-3 bg-surface-bright border border-surface-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-outline-variant"
                    id="phone"
                    name="phone"
                    placeholder="请输入您的手机号码"
                    required
                    type="tel"
                  />
                </div>
              </div>
              {/* Verification Code */}
              <div>
                <label
                  className="block font-label-sm text-label-sm text-on-surface mb-2"
                  htmlFor="code"
                >
                  验证码
                </label>
                <div className="flex gap-4">
                  <input
                    className="flex-grow px-4 py-3 bg-surface-bright border border-surface-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-outline-variant"
                    id="code"
                    name="code"
                    placeholder="6位验证码"
                    type="text"
                  />
                  <button
                    className="px-6 py-3 border border-surface-variant rounded-lg font-label-sm text-label-sm text-on-surface-variant cursor-not-allowed opacity-60 whitespace-nowrap"
                    type="button"
                    disabled
                  >
                    暂未开放
                  </button>
                </div>
                <p className="mt-1 font-caption text-caption text-on-surface-variant">
                  短信验证码登录暂未开放，请使用密码登录
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Phone */}
              <div>
                <label
                  className="block font-label-sm text-label-sm text-on-surface mb-2"
                  htmlFor="account"
                >
                  手机号
                </label>
                <input
                  className="w-full px-4 py-3 bg-surface-bright border border-surface-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-outline-variant"
                  id="account"
                  name="account"
                  placeholder="请输入手机号"
                  required
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              {/* Password */}
              <div>
                <label
                  className="block font-label-sm text-label-sm text-on-surface mb-2"
                  htmlFor="password"
                >
                  密码
                </label>
                <input
                  className="w-full px-4 py-3 bg-surface-bright border border-surface-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-outline-variant"
                  id="password"
                  name="password"
                  placeholder="请输入密码"
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Actions Row */}
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center">
              <input
                className="w-4 h-4 text-primary bg-surface-bright border-surface-variant rounded focus:ring-primary focus:ring-offset-0"
                id="remember"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <label
                className="ml-2 font-caption text-caption text-on-surface-variant cursor-pointer"
                htmlFor="remember"
              >
                记住我
              </label>
            </div>
            <Link
              to="/forgot-password"
              className="font-caption text-caption text-primary hover:underline"
            >
              忘记密码？
            </Link>
          </div>

          {/* Submit */}
          <button
            className="w-full py-4 bg-primary text-on-primary rounded-lg font-label-sm text-label-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            type="submit"
            disabled={loading}
          >
            {loading ? '登录中...' : '登录'}
            {!loading && <Icon name="arrow_forward" size={18} />}
          </button>
        </form>

        {/* Register Link */}
        <div className="mt-8 text-center">
          <p className="font-caption text-caption text-on-surface-variant">
            还没有账号？{' '}
            <Link to="/register" className="text-primary font-medium hover:underline">
              立即注册
            </Link>
          </p>
        </div>

        {/* Alternative Login */}
        <div className="mt-8 pt-8 border-t border-surface-variant">
          <p className="text-center font-caption text-caption text-outline mb-4">
            或使用以下方式继续
          </p>
          <div className="flex justify-center gap-4">
            <button
              className="w-12 h-12 rounded-full border border-surface-variant flex items-center justify-center text-on-surface-variant hover:text-primary hover:border-primary transition-colors"
              type="button"
              aria-label="邮箱登录"
            >
              <Icon name="mail" />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Login;
