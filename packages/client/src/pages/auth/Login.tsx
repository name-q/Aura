import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';

type LoginTab = 'phone' | 'password';

const Login: React.FC = () => {
  const [activeTab, setActiveTab] = useState<LoginTab>('phone');
  const [rememberMe, setRememberMe] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: implement login logic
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
                    required
                    type="text"
                  />
                  <button
                    className="px-6 py-3 border border-surface-variant rounded-lg font-label-sm text-label-sm text-primary hover:bg-surface-container-low transition-colors whitespace-nowrap"
                    type="button"
                  >
                    获取验证码
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Email/Phone */}
              <div>
                <label
                  className="block font-label-sm text-label-sm text-on-surface mb-2"
                  htmlFor="account"
                >
                  邮箱 / 手机号
                </label>
                <input
                  className="w-full px-4 py-3 bg-surface-bright border border-surface-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-outline-variant"
                  id="account"
                  name="account"
                  placeholder="请输入邮箱或手机号"
                  required
                  type="text"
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
            className="w-full py-4 bg-primary text-on-primary rounded-lg font-label-sm text-label-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
            type="submit"
          >
            登录
            <Icon name="arrow_forward" size={18} />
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
