import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { toast } from '../../components/ui/Toast';
import api from '../../services/api';

type Step = 1 | 2 | 3;
type ResetMethod = 'phone' | 'email';

const ForgotPassword: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState<ResetMethod>('phone');
  const [smsEnabled, setSmsEnabled] = useState(false);

  // Phone method
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [sendingCode, setSendingCode] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Email method
  const [email, setEmail] = useState('');

  // Step 2
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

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

  // 发送重置密码验证码
  const handleSendCode = useCallback(async () => {
    if (!phone.trim()) {
      toast.error('请输入手机号');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(phone.trim())) {
      toast.error('手机号格式不正确');
      return;
    }
    if (countdown > 0 || sendingCode) return;

    setSendingCode(true);
    try {
      await api.post('/client/auth/sms/send-reset', { phone: phone.trim() });
      toast.success('验证码已发送');
      setCountdown(60);
    } catch (err: any) {
      toast.error(err?.message || '发送失败');
    } finally {
      setSendingCode(false);
    }
  }, [phone, countdown, sendingCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (currentStep === 1) {
      if (method === 'phone' && smsEnabled) {
        if (!phone.trim()) {
          toast.error('请输入手机号码');
          return;
        }
        if (!/^1[3-9]\d{9}$/.test(phone.trim())) {
          toast.error('手机号格式不正确');
          return;
        }
        if (!code.trim()) {
          toast.error('请输入验证码');
          return;
        }
        if (code.trim().length !== 6) {
          toast.error('验证码为6位数字');
          return;
        }
        setCurrentStep(2);
      } else {
        // Email method
        if (!email.trim()) {
          toast.error('请输入邮箱');
          return;
        }
        setLoading(true);
        try {
          await api.post('/client/auth/forgot-password', { email: email.trim() });
          toast.success('重置链接已发送到您的邮箱');
          setCurrentStep(3);
        } catch (err: any) {
          toast.error(err?.message || '发送失败');
        } finally {
          setLoading(false);
        }
      }
      return;
    }

    if (currentStep === 2) {
      if (!newPassword.trim()) {
        toast.error('请输入新密码');
        return;
      }
      if (newPassword.length < 6) {
        toast.error('密码长度不能少于6位');
        return;
      }
      if (newPassword !== confirmPassword) {
        toast.error('两次输入的密码不一致');
        return;
      }

      setLoading(true);
      try {
        await api.post('/client/auth/reset-password-by-phone', {
          phone: phone.trim(),
          code: code.trim(),
          newPassword,
        });
        toast.success('密码重置成功');
        setCurrentStep(3);
      } catch (err: any) {
        const message = err?.message || err?.msg || '重置失败，请重试';
        toast.error(message);
      } finally {
        setLoading(false);
      }
    }
  };

  const steps = [
    { label: '验证', step: 1 },
    { label: '重置', step: 2 },
    { label: '完成', step: 3 },
  ];

  return (
    <main className="flex-grow flex items-center justify-center pt-[64px] px-gutter py-stack-lg">
      <div className="w-full max-w-md bg-surface-container-lowest rounded-xl p-stack-md sm:p-stack-lg shadow-[0px_10px_30px_rgba(0,0,0,0.04)] border border-outline-variant/30">
        {/* Header */}
        <div className="text-center mb-stack-md">
          <h1 className="font-h2 text-h2 text-primary mb-unit">忘记密码</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            按照以下步骤恢复访问权限。
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="flex items-center justify-between mb-stack-lg relative">
          <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-full h-[1px] bg-outline-variant z-0" />
          {steps.map((s) => (
            <div key={s.step} className="relative z-10 flex flex-col items-center gap-2 bg-surface-container-lowest px-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-label-sm text-label-sm ${
                  s.step <= currentStep
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-high text-on-surface-variant border border-outline-variant'
                }`}
              >
                {s.step}
              </div>
              <span
                className={`font-label-sm text-label-sm absolute -bottom-6 whitespace-nowrap ${
                  s.step <= currentStep ? 'text-primary' : 'text-on-surface-variant'
                }`}
              >
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {/* Form */}
        <form className="flex flex-col gap-stack-sm" onSubmit={handleSubmit}>
          {currentStep === 1 && (
            <>
              {/* Method Tabs - only show when SMS is enabled */}
              {smsEnabled && (
                <div className="flex border-b border-surface-variant mb-4">
                  <button
                    className={`flex-1 pb-3 text-center font-label-sm text-label-sm transition-colors ${
                      method === 'phone'
                        ? 'text-primary border-b-2 border-primary'
                        : 'text-on-surface-variant hover:text-primary'
                    }`}
                    onClick={() => setMethod('phone')}
                    type="button"
                  >
                    手机号验证
                  </button>
                  <button
                    className={`flex-1 pb-3 text-center font-label-sm text-label-sm transition-colors ${
                      method === 'email'
                        ? 'text-primary border-b-2 border-primary'
                        : 'text-on-surface-variant hover:text-primary'
                    }`}
                    onClick={() => setMethod('email')}
                    type="button"
                  >
                    邮箱验证
                  </button>
                </div>
              )}

              {method === 'phone' && smsEnabled ? (
                <>
                  {/* Phone Number */}
                  <div className="flex flex-col gap-unit">
                    <label className="font-label-sm text-label-sm text-on-surface" htmlFor="phone">
                      手机号码
                    </label>
                    <div className="relative flex items-center">
                      <Icon name="phone_android" size={20} className="absolute left-3 text-on-surface-variant" />
                      <input
                        className="w-full bg-surface-container-lowest border border-outline-variant rounded font-body-md text-body-md text-primary py-3 pl-10 pr-3 focus:border-primary focus:ring-0 transition-colors placeholder:text-outline"
                        id="phone"
                        placeholder="请输入手机号"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>
                  {/* Verification Code */}
                  <div className="flex flex-col gap-unit">
                    <label className="font-label-sm text-label-sm text-on-surface" htmlFor="code">
                      验证码
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-grow flex items-center">
                        <Icon name="lock" size={20} className="absolute left-3 text-on-surface-variant" />
                        <input
                          className="w-full bg-surface-container-lowest border border-outline-variant rounded font-body-md text-body-md text-primary py-3 pl-10 pr-3 focus:border-primary focus:ring-0 transition-colors placeholder:text-outline"
                          id="code"
                          placeholder="请输入6位验证码"
                          type="text"
                          maxLength={6}
                          value={code}
                          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                        />
                      </div>
                      <button
                        className={`px-4 py-3 border rounded font-label-sm text-label-sm whitespace-nowrap transition-colors ${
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
                            : '发送验证码'}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Email */}
                  <div className="flex flex-col gap-unit">
                    <label className="font-label-sm text-label-sm text-on-surface" htmlFor="email">
                      邮箱地址
                    </label>
                    <div className="relative flex items-center">
                      <Icon name="mail" size={20} className="absolute left-3 text-on-surface-variant" />
                      <input
                        className="w-full bg-surface-container-lowest border border-outline-variant rounded font-body-md text-body-md text-primary py-3 pl-10 pr-3 focus:border-primary focus:ring-0 transition-colors placeholder:text-outline"
                        id="email"
                        placeholder="请输入注册邮箱"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {currentStep === 2 && (
            <>
              <div className="flex flex-col gap-unit">
                <label className="font-label-sm text-label-sm text-on-surface" htmlFor="new_password">
                  新密码
                </label>
                <input
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded font-body-md text-body-md text-primary py-3 px-3 focus:border-primary focus:ring-0 transition-colors placeholder:text-outline"
                  id="new_password"
                  placeholder="请输入新密码（至少6位）"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-unit">
                <label className="font-label-sm text-label-sm text-on-surface" htmlFor="confirm_password">
                  确认新密码
                </label>
                <input
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded font-body-md text-body-md text-primary py-3 px-3 focus:border-primary focus:ring-0 transition-colors placeholder:text-outline"
                  id="confirm_password"
                  placeholder="再次输入新密码"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </>
          )}

          {currentStep === 3 && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Icon name="check_circle" size={32} className="text-primary" />
              </div>
              <h3 className="font-h3 text-h3 text-primary mb-2">
                {method === 'phone' ? '密码重置成功' : '邮件已发送'}
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                {method === 'phone'
                  ? '您的密码已成功重置，请使用新密码登录。'
                  : '重置链接已发送到您的邮箱，请查收。'}
              </p>
            </div>
          )}

          {/* Action Button */}
          {currentStep < 3 ? (
            <button
              className="w-full bg-primary text-on-primary font-label-sm text-label-sm py-4 rounded mt-stack-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              type="submit"
              disabled={loading}
            >
              {loading
                ? '处理中...'
                : currentStep === 1
                  ? method === 'email'
                    ? '发送重置链接'
                    : '验证并继续'
                  : '重置密码'}
              {!loading && <Icon name="arrow_forward" size={18} />}
            </button>
          ) : (
            <Link
              to="/login"
              className="w-full bg-primary text-on-primary font-label-sm text-label-sm py-4 rounded mt-stack-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
            >
              返回登录
            </Link>
          )}

          {/* Back to Login */}
          {currentStep < 3 && (
            <div className="text-center mt-stack-sm">
              <Link
                to="/login"
                className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors inline-flex items-center justify-center gap-1"
              >
                <Icon name="arrow_back" size={16} />
                返回登录
              </Link>
            </div>
          )}
        </form>
      </div>
    </main>
  );
};

export default ForgotPassword;
