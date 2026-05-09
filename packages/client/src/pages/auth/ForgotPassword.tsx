import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';

type Step = 1 | 2 | 3;

const ForgotPassword: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<Step>(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep < 3) {
      setCurrentStep((currentStep + 1) as Step);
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
              {/* Phone Number */}
              <div className="flex flex-col gap-unit">
                <label className="font-label-sm text-label-sm text-on-surface" htmlFor="phone">
                  手机号码
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px]">
                    phone_iphone
                  </span>
                  <input
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded font-body-md text-body-md text-primary py-3 pl-10 pr-3 focus:border-primary focus:ring-0 transition-colors placeholder:text-outline"
                    id="phone"
                    placeholder="+86 138 0000 0000"
                    type="tel"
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
                    <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px]">
                      pin
                    </span>
                    <input
                      className="w-full bg-surface-container-lowest border border-outline-variant rounded font-body-md text-body-md text-primary py-3 pl-10 pr-3 focus:border-primary focus:ring-0 transition-colors placeholder:text-outline"
                      id="code"
                      placeholder="请输入6位验证码"
                      type="text"
                    />
                  </div>
                  <button
                    className="bg-surface-bright border border-outline-variant text-primary font-label-sm text-label-sm px-4 rounded hover:bg-surface-container-low transition-colors whitespace-nowrap"
                    type="button"
                  >
                    发送验证码
                  </button>
                </div>
              </div>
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
                  placeholder="请输入新密码"
                  type="password"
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
                />
              </div>
            </>
          )}

          {currentStep === 3 && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Icon name="check_circle" size={32} className="text-primary" />
              </div>
              <h3 className="font-h3 text-h3 text-primary mb-2">密码重置成功</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                您的密码已成功重置，请使用新密码登录。
              </p>
            </div>
          )}

          {/* Action Button */}
          {currentStep < 3 ? (
            <button
              className="w-full bg-primary text-on-primary font-label-sm text-label-sm py-4 rounded mt-stack-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              type="submit"
            >
              {currentStep === 1 ? '验证并继续' : '重置密码'}
              <Icon name="arrow_forward" size={18} />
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
