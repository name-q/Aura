import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { toast } from '../../components/ui/Toast';
import { useUserStore } from '../../stores/user';
import { useConfigStore } from '../../stores/config';
import api from '../../services/api';

type LoginTab = 'password' | 'sms';

const Login: React.FC = () => {
  const [activeTab, setActiveTab] = useState<LoginTab>('password');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [smsPhone, setSmsPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const login = useUserStore((s) => s.login);
  const setUser = useUserStore((s) => s.setUser);
  const setToken = useUserStore((s) => s.setToken);
  const siteName = useConfigStore((s) => s.config.siteName);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 如果是被 401 踢出来的，显示提示
  useEffect(() => {
    if (searchParams.get('expired') === '1') {
      toast.warning('登录已过期，请重新登录');
    }
  }, [searchParams]);

  // 获取登录方式配置
  useEffect(() => {
    api.get('/client/auth/login-methods')
      .then((res: any) => {
        setSmsEnabled(res?.sms === true);
      })
      .catch(() => {
        setSmsEnabled(false);
      });
  }, []);

  // 倒计时
  useEffect(() => {
    if (countdown > 0) {
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [countdown]);

  // 发送验证码
  const handleSendCode = useCallback(async () => {
    if (!smsPhone.trim()) {
      toast.error('请输入手机号');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(smsPhone.trim())) {
      toast.error('手机号格式不正确');
      return;
    }
    if (countdown > 0 || sendingCode) return;

    setSendingCode(true);
    try {
      await api.post('/client/auth/sms/send', { phone: smsPhone.trim() });
      toast.success('验证码已发送');
      setCountdown(60);
    } catch (err: any) {
      const msg = err?.message || '发送失败';
      toast.error(msg);
    } finally {
      setSendingCode(false);
    }
  }, [smsPhone, countdown, sendingCode]);

  // 密码登录
  const handlePasswordLogin = async () => {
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

  // 短信登录
  const handleSmsLogin = async () => {
    if (!smsPhone.trim()) {
      toast.error('请输入手机号');
      return;
    }
    if (!smsCode.trim()) {
      toast.error('请输入验证码');
      return;
    }
    if (smsCode.trim().length !== 6) {
      toast.error('验证码为6位数字');
      return;
    }

    setLoading(true);
    try {
      const res: any = await api.post('/client/auth/sms/login', {
        phone: smsPhone.trim(),
        code: smsCode.trim(),
      });
      // 手动设置 token 和 user
      const { token, user } = res;
      localStorage.setItem('aura_token', token);
      setToken(token);
      setUser({
        id: user.id,
        username: user.phone || '',
        nickname: user.realName || '',
        avatar: user.avatar || '',
        phone: user.phone || '',
        email: user.email || '',
        company: user.enterprise?.name || '',
      });
      toast.success('登录成功');
      navigate('/', { replace: true });
    } catch (err: any) {
      const message = err?.message || '登录失败，请重试';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'password') {
      await handlePasswordLogin();
    } else {
      await handleSmsLogin();
    }
  };

  return (
    <main className="flex-grow flex items-center justify-center pt-24 pb-16 px-6">
      <div className="w-full max-w-md bg-surface-container-lowest p-8 md:p-10 border border-surface-variant rounded-lg shadow-[0px_10px_30px_rgba(0,0,0,0.04)]">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="font-h2 text-h2 text-primary mb-2">欢迎回来</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            登录以继续访问 {siteName}。
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-surface-variant mb-8 relative">
          {smsEnabled && (
            <button
              className={`flex-1 pb-3 text-center font-label-sm text-label-sm transition-colors ${
                activeTab === 'sms'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
              onClick={() => setActiveTab('sms')}
              type="button"
            >
              手机登录
            </button>
          )}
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
          {activeTab === 'sms' ? (
            <div className="space-y-4">
              {/* Phone Number */}
              <div>
                <label
                  className="block font-label-sm text-label-sm text-on-surface mb-2"
                  htmlFor="sms-phone"
                >
                  手机号码
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-on-surface-variant font-body-md text-body-md">
                    +86
                  </span>
                  <input
                    className="w-full pl-14 pr-4 py-3 bg-surface-bright border border-surface-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-outline-variant"
                    id="sms-phone"
                    name="sms-phone"
                    placeholder="请输入您的手机号码"
                    type="tel"
                    value={smsPhone}
                    onChange={(e) => setSmsPhone(e.target.value)}
                  />
                </div>
              </div>
              {/* Verification Code */}
              <div>
                <label
                  className="block font-label-sm text-label-sm text-on-surface mb-2"
                  htmlFor="sms-code"
                >
                  验证码
                </label>
                <div className="flex gap-3">
                  <input
                    className="flex-grow px-4 py-3 bg-surface-bright border border-surface-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-outline-variant"
                    id="sms-code"
                    name="sms-code"
                    placeholder="6位验证码"
                    type="text"
                    maxLength={6}
                    value={smsCode}
                    onChange={(e) => setSmsCode(e.target.value.replace(/\D/g, ''))}
                  />
                  <button
                    className={`px-5 py-3 border rounded-lg font-label-sm text-label-sm whitespace-nowrap transition-colors ${
                      countdown > 0 || sendingCode
                        ? 'border-surface-variant text-on-surface-variant cursor-not-allowed opacity-60'
                        : 'border-primary text-primary hover:bg-primary/5 cursor-pointer'
                    }`}
                    type="button"
                    disabled={countdown > 0 || sendingCode}
                    onClick={handleSendCode}
                  >
                    {sendingCode
                      ? '发送中...'
                      : countdown > 0
                        ? `${countdown}s`
                        : '获取验证码'}
                  </button>
                </div>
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
