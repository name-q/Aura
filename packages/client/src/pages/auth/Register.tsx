import React from 'react';
import { Link } from 'react-router-dom';

const Register: React.FC = () => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: implement register logic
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
                />
              </div>
              <div>
                <label className="block font-label-sm text-label-sm text-on-surface mb-2" htmlFor="code">
                  验证码
                </label>
                <div className="flex gap-2">
                  <input
                    className="flex-1 h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline/60"
                    id="code"
                    placeholder="6位验证码"
                    type="text"
                  />
                  <button
                    className="h-[48px] px-6 bg-surface-container border border-outline-variant rounded-lg font-label-sm text-label-sm text-on-surface hover:bg-surface-dim transition-colors whitespace-nowrap"
                    type="button"
                  >
                    发送验证码
                  </button>
                </div>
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
                  />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm text-on-surface mb-2" htmlFor="credit_code">
                    统一社会信用代码
                  </label>
                  <input
                    className="w-full h-[48px] bg-surface-bright border border-outline-variant rounded-lg px-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors placeholder:text-outline/60"
                    id="credit_code"
                    placeholder="18位信用代码"
                    type="text"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4">
              <button
                className="w-full h-[56px] bg-primary text-on-primary rounded-lg font-label-sm text-label-sm hover:opacity-90 transition-opacity active:scale-[0.98]"
                type="submit"
              >
                立即注册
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
          </form>
        </div>
      </div>
    </main>
  );
};

export default Register;
