import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from '../../components/ui/Toast';
import { useUserStore } from '../../stores/user';
import api from '../../services/api';

const Register: React.FC = () => {
  const navigate = useNavigate();
  const register = useUserStore((s) => s.register);
  const [loading, setLoading] = useState(false);
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sendingCode, setSendingCode] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [form, setForm] = useState({
    phone: '',
    password: '',
    confirmPassword: '',
    enterpriseName: '',
    contact: '',
    email: '',
    smsCode: '',
  });

  // 获取 SMS 是否启用
  useEffect(() => {
    api.get('/client/auth/login-methods')
      .then((res: any) => {
        setSmsEnabled(res?.sms === true);
      })
      .catch(() => setSmsEnabled(false));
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

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // 发送注册验证码
  const handleSendCode = useCallback(async () => {
    if (!form.phone.trim()) {
      toast.error('请先输入手机号码');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(form.phone.trim())) {
      toast.error('手机号格式不正确');
      return;
    }
    if (countdown > 0 || sendingCode) return;

    setSendingCode(true);
    try {
      await api.post('/client/auth/sms/send-register', { phone: form.phone.trim() });
      toast.success('验证码已发送');
      setCountdown(60);
    } catch (err: any) {
      toast.error(err?.message || '发送失败');
    } finally {
      setSendingCode(false);
    }
  }, [form.phone, countdown, sendingCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.phone.trim()) {
      toast.error('请输入手机号码');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(form.phone.trim())) {
      toast.error('手机号格式不正确');
      return;
    }
    if (smsEnabled && !form.smsCode.trim()) {
      toast.error('请输入短信验证码');
      return;
    }
    if (!form.password.trim()) {
      toast.error('请设置密码');
      return;
    }
    if (form.password.length < 6) {
      toast.error('密码长度不能少于6位');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('两次输入的密码不一致');
      return;
    }
    if (!form.enterpriseName.trim()) {
      toast.error('请输入企业名称');
      return;
    }

    setLoading(true);
    try {
      await register({
        phone: form.phone.trim(),
        password: form.password,
        enterpriseName: form.enterpriseName.trim(),
        contact: form.contact.trim() || form.phone.trim(),
        email: form.email.trim(),
        ...(smsEnabled && form.smsCode ? { smsCode: form.smsCode.trim() } : {}),
      });
      toast.success('注册成功');
      navigate('/', { replace: true });
    } catch (err: any) {
      const message = err?.message || err?.msg || '注册失败，请重试';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen pt-[100px] pb-[80px] px-6 max-w-[1280px] mx-auto flex flex-col md:flex-row items-center gap-gutter">
      {/* Left Side: Image */}
      <div className="hidden md:block w-1/2 h-[760px] rounded-xl overflow-hidden bg-surface-container-low relative">
        <img
          alt="Aura Minimalist Concept"
          className="w-full h-full object-cover object-center"
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuAjWEdpgtHW2mdpvVpWBKj3-eAm31hKhdPBK4-nmLKiy_3ylbWwP1ZRFLcSGTpsdWqgUryW12RV8HWZX9hub2tF2bYfz059s-VAqk_gjtZALo4YZ0aGUTi0QlExeQ-_flrlRAwXchW0pCcGZ4J9c_JVXla8rOobnvUJW-cqbd1xKbGMFd8Qupa9_G74mYDkAnXwQC5MPi5kzezOODGARNKwEvxH7TbnDX1HqxKBX5dkNWFfyg92ogjvdIif9O0SKwCoCANvyBI6DhA"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12">
          <h2 className="font-h2 text-h2 text-white mb-4">提升您的采购体验。</h2>
          <p className="font-body-lg text-body-lg text-white/80 max-w-md">
            加入 Aura 灵光商城，体验无缝的高端企业采购。
          </p>
        </div>
      </div>

      {/* Right Side: Registration Form */}
      <div className="w-full md:w-1/2 flex justify-center">
        <div className="w-full max-w-[440px]">
          <div className="mb-stack-md">
            <h1 className="font-h1 text-h1 text-primary mb-2">创建账号</h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              注册以获取企业级解决方案。
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Account Details */}
            <div className="space-y-4">
              <div>
                <label className="block font-label-sm text-label-sm text-on-surface mb-2" htmlFor="phone">
                  手机号码
                </label>
                <input
                  className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline/60"
                  id="phone"
                  placeholder="请输入手机号"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                />
              </div>

              {/* SMS Code - only show when SMS is enabled */}
              {smsEnabled && (
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface mb-2" htmlFor="smsCode">
                    短信验证码
                  </label>
                  <div className="flex gap-3">
                    <input
                      className="flex-grow h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline/60"
                      id="smsCode"
                      placeholder="请输入6位验证码"
                      type="text"
                      maxLength={6}
                      value={form.smsCode}
                      onChange={(e) => updateField('smsCode', e.target.value.replace(/\D/g, ''))}
                    />
                    <button
                      className={`h-[48px] px-5 border rounded-lg font-label-sm text-label-sm whitespace-nowrap transition-colors ${
                        countdown > 0 || sendingCode
                          ? 'border-outline-variant text-on-surface-variant cursor-not-allowed opacity-60'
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
              )}

              <div>
                <label className="block font-label-sm text-label-sm text-on-surface mb-2" htmlFor="email">
                  邮箱（选填）
                </label>
                <input
                  className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline/60"
                  id="email"
                  placeholder="请输入邮箱"
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                />
              </div>
              <div>
                <label className="block font-label-sm text-label-sm text-on-surface mb-2" htmlFor="password">
                  设置密码
                </label>
                <input
                  className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline/60"
                  id="password"
                  placeholder="创建一个强度高的密码"
                  type="password"
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                />
              </div>
              <div>
                <label className="block font-label-sm text-label-sm text-on-surface mb-2" htmlFor="confirm_password">
                  确认密码
                </label>
                <input
                  className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline/60"
                  id="confirm_password"
                  placeholder="再次输入密码"
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => updateField('confirmPassword', e.target.value)}
                />
              </div>
            </div>

            <hr className="border-outline-variant my-stack-md" />

            {/* Enterprise Information */}
            <div>
              <h3 className="font-h3 text-h3 text-primary mb-6">企业信息</h3>
              <div className="space-y-4">
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface mb-2" htmlFor="enterprise_name">
                    企业名称
                  </label>
                  <input
                    className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline/60"
                    id="enterprise_name"
                    placeholder="企业工商注册全称"
                    type="text"
                    value={form.enterpriseName}
                    onChange={(e) => updateField('enterpriseName', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface mb-2" htmlFor="contact">
                    联系人（选填）
                  </label>
                  <input
                    className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline/60"
                    id="contact"
                    placeholder="联系人姓名"
                    type="text"
                    value={form.contact}
                    onChange={(e) => updateField('contact', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4">
              <button
                className="w-full h-[56px] bg-primary text-on-primary rounded-lg font-label-sm text-label-sm hover:opacity-90 transition-opacity active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
                type="submit"
                disabled={loading}
              >
                {loading ? '注册中...' : '立即注册'}
              </button>
            </div>

            <p className="font-caption text-caption text-on-surface-variant text-center mt-4">
              注册即表示您同意我们的{' '}
              <Link to="/terms" className="text-primary underline underline-offset-2">
                服务条款
              </Link>{' '}
              和{' '}
              <Link to="/privacy" className="text-primary underline underline-offset-2">
                隐私政策
              </Link>
              。
            </p>

            <p className="font-caption text-caption text-on-surface-variant text-center">
              已有账号？{' '}
              <Link to="/login" className="text-primary font-medium hover:underline">
                立即登录
              </Link>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
};

export default Register;
