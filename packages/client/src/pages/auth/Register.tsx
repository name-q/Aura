import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload, X } from 'lucide-react';
import { toast } from '../../components/ui/Toast';
import { useUserStore } from '../../stores/user';
import api from '../../services/api';

const DEFAULT_BANNER = 'https://lh3.googleusercontent.com/aida-public/AB6AXuAjWEdpgtHW2mdpvVpWBKj3-eAm31hKhdPBK4-nmLKiy_3ylbWwP1ZRFLcSGTpsdWqgUryW12RV8HWZX9hub2tF2bYfz059s-VAqk_gjtZALo4YZ0aGUTi0QlExeQ-_flrlRAwXchW0pCcGZ4J9c_JVXla8rOobnvUJW-cqbd1xKbGMFd8Qupa9_G74mYDkAnXwQC5MPi5kzezOODGARNKwEvxH7TbnDX1HqxKBX5dkNWFfyg92ogjvdIif9O0SKwCoCANvyBI6DhA';

const Register: React.FC = () => {
  const navigate = useNavigate();
  const register = useUserStore((s) => s.register);
  const [loading, setLoading] = useState(false);
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sendingCode, setSendingCode] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Banner image & text
  const [bannerUrl, setBannerUrl] = useState(DEFAULT_BANNER);
  const [bannerTitle, setBannerTitle] = useState('提升您的采购体验。');
  const [bannerSubtitle, setBannerSubtitle] = useState('加入 Aura 灵光商城，体验无缝的高端企业采购。');

  // License upload - local file + preview
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [licensePreview, setLicensePreview] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    phone: '',
    password: '',
    confirmPassword: '',
    enterpriseName: '',
    contact: '',
    email: '',
    smsCode: '',
  });

  // 获取注册页 Banner
  useEffect(() => {
    api.get('/client/config/register-banner')
      .then((res: any) => {
        const url = res?.imageUrl || res?.url;
        if (url) setBannerUrl(url);
        if (res?.title) setBannerTitle(res.title);
        if (res?.subtitle) setBannerSubtitle(res.subtitle);
      })
      .catch(() => {});
  }, []);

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

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (licensePreview) URL.revokeObjectURL(licensePreview);
    };
  }, [licensePreview]);

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // 选择文件 - 只做本地预览，不立即上传
  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('请上传图片文件');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('图片大小不能超过 5MB');
      return;
    }

    // Revoke previous preview URL
    if (licensePreview) URL.revokeObjectURL(licensePreview);

    setLicenseFile(file);
    setLicensePreview(URL.createObjectURL(file));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const removeLicense = () => {
    if (licensePreview) URL.revokeObjectURL(licensePreview);
    setLicenseFile(null);
    setLicensePreview('');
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

  // 上传营业执照（带验证码验证）
  const uploadLicenseVerified = async (file: File, phone: string, smsCode: string): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('phone', phone);
    formData.append('smsCode', smsCode);
    const res = await fetch('/api/upload/public-image-verified', {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (data.code === 0 && data.data?.url) {
      return data.data.url;
    }
    throw new Error(data.message || '图片上传失败');
  };

  // 上传营业执照（无验证码，公开接口）
  const uploadLicensePublic = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/upload/public-image', {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (data.code === 0 && data.data?.url) {
      return data.data.url;
    }
    throw new Error(data.message || '图片上传失败');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Form validation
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
    if (smsEnabled && !licenseFile) {
      toast.error('请上传营业执照');
      return;
    }

    setLoading(true);
    try {
      let licenseImageUrl = '';

      // Upload license image if file selected
      if (licenseFile) {
        try {
          if (smsEnabled && form.smsCode.trim()) {
            // SMS enabled: use verified upload endpoint
            licenseImageUrl = await uploadLicenseVerified(
              licenseFile,
              form.phone.trim(),
              form.smsCode.trim()
            );
          } else {
            // SMS not enabled: use public upload endpoint
            licenseImageUrl = await uploadLicensePublic(licenseFile);
          }
        } catch (uploadErr: any) {
          toast.error(uploadErr?.message || '营业执照上传失败，请重试');
          setLoading(false);
          return;
        }
      }

      // Submit registration
      await register({
        phone: form.phone.trim(),
        password: form.password,
        enterpriseName: form.enterpriseName.trim(),
        contact: form.contact.trim() || form.phone.trim(),
        email: form.email.trim(),
        ...(smsEnabled && form.smsCode ? { smsCode: form.smsCode.trim() } : {}),
        ...(licenseImageUrl ? { licenseImage: licenseImageUrl } : {}),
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
    <main className="min-h-screen pt-[60px] pb-[60px] px-4 sm:px-6 max-w-[1280px] mx-auto flex flex-col md:flex-row items-center gap-8 md:gap-gutter">
      {/* Left Side: Banner Image */}
      <div className="hidden md:block w-1/2 h-[760px] rounded-xl overflow-hidden bg-surface-container-low relative">
        <img
          alt="Aura Minimalist Concept"
          className="w-full h-full object-cover object-center"
          src={bannerUrl}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12">
          <h2 className="font-h2 text-h2 text-white mb-4">{bannerTitle}</h2>
          <p className="font-body-lg text-body-lg text-white/80 max-w-md">
            {bannerSubtitle}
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

                {/* License Upload - Local preview only, upload on submit */}
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface mb-2">
                    营业执照{smsEnabled ? <span className="text-error ml-1">*</span> : '（选填）'}
                  </label>

                  {!licensePreview ? (
                    <div
                      className="w-full border-2 border-dashed border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
                      onClick={() => fileInputRef.current?.click()}
                      onDrop={handleDrop}
                      onDragOver={handleDragOver}
                      role="button"
                      tabIndex={0}
                      aria-label="上传营业执照"
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
                    >
                      <Upload className="w-8 h-8 text-outline mb-2" />
                      <span className="font-body-sm text-body-sm text-on-surface-variant text-center">
                        点击或拖拽上传营业执照
                      </span>
                      <span className="font-caption text-caption text-outline mt-1">
                        支持 JPG、PNG，不超过 5MB
                      </span>
                    </div>
                  ) : (
                    <div className="relative w-full rounded-lg overflow-hidden border border-outline-variant bg-surface-container-low">
                      <img
                        src={licensePreview}
                        alt="营业执照预览"
                        className="w-full h-[160px] sm:h-[200px] object-contain bg-white"
                      />
                      <button
                        type="button"
                        className="absolute top-2 right-2 w-7 h-7 bg-error/90 text-white rounded-full flex items-center justify-center hover:bg-error transition-colors"
                        onClick={removeLicense}
                        aria-label="删除营业执照"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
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
