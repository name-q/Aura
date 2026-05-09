import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './ForgotPassword.module.less';

type Step = 1 | 2 | 3;

const ForgotPassword: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<Step>(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep < 3) {
      setCurrentStep((prev) => (prev + 1) as Step);
    }
  };

  const stepLabels = ['验证', '重置', '完成'];

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        {/* Header */}
        <div className={styles.header}>
          <h1 className={styles.title}>忘记密码</h1>
          <p className={styles.subtitle}>按照以下步骤恢复访问权限。</p>
        </div>

        {/* Progress Indicator */}
        <div className={styles.progress}>
          <div className={styles.progressLine} />
          {stepLabels.map((label, index) => {
            const stepNum = (index + 1) as Step;
            const isActive = stepNum <= currentStep;
            return (
              <div key={stepNum} className={styles.stepItem}>
                <div
                  className={`${styles.stepCircle} ${isActive ? styles.stepActive : ''}`}
                >
                  {stepNum}
                </div>
                <span
                  className={`${styles.stepLabel} ${isActive ? styles.stepLabelActive : ''}`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Form */}
        <form className={styles.form} onSubmit={handleSubmit}>
          {currentStep === 1 && (
            <>
              {/* Phone Number */}
              <div className={styles.field}>
                <label htmlFor="fp-phone" className={styles.label}>手机号码</label>
                <div className={styles.inputWithIcon}>
                  <span className="material-symbols-outlined">phone_iphone</span>
                  <input
                    id="fp-phone"
                    type="tel"
                    placeholder="+86 138 0000 0000"
                    required
                    className={styles.input}
                  />
                </div>
              </div>

              {/* Verification Code */}
              <div className={styles.field}>
                <label htmlFor="fp-code" className={styles.label}>验证码</label>
                <div className={styles.codeRow}>
                  <div className={styles.inputWithIcon}>
                    <span className="material-symbols-outlined">pin</span>
                    <input
                      id="fp-code"
                      type="text"
                      placeholder="请输入6位验证码"
                      required
                      className={styles.input}
                    />
                  </div>
                  <button type="button" className={styles.codeBtn}>
                    发送验证码
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button type="submit" className={styles.submitBtn}>
                验证并继续
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </>
          )}

          {currentStep === 2 && (
            <>
              {/* New Password */}
              <div className={styles.field}>
                <label htmlFor="fp-new-password" className={styles.label}>新密码</label>
                <div className={styles.inputWithIcon}>
                  <span className="material-symbols-outlined">lock</span>
                  <input
                    id="fp-new-password"
                    type="password"
                    placeholder="请输入新密码"
                    required
                    className={styles.input}
                  />
                </div>
              </div>

              {/* Confirm Password */}
              <div className={styles.field}>
                <label htmlFor="fp-confirm-password" className={styles.label}>确认新密码</label>
                <div className={styles.inputWithIcon}>
                  <span className="material-symbols-outlined">lock</span>
                  <input
                    id="fp-confirm-password"
                    type="password"
                    placeholder="再次输入新密码"
                    required
                    className={styles.input}
                  />
                </div>
              </div>

              {/* Submit */}
              <button type="submit" className={styles.submitBtn}>
                重置密码
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </>
          )}

          {currentStep === 3 && (
            <div className={styles.successState}>
              <div className={styles.successIcon}>
                <span className="material-symbols-outlined">check_circle</span>
              </div>
              <h3 className={styles.successTitle}>密码重置成功</h3>
              <p className={styles.successDesc}>您的密码已成功更新，请使用新密码登录。</p>
              <Link to="/login" className={styles.submitBtn}>
                返回登录
              </Link>
            </div>
          )}
        </form>

        {/* Back to Login */}
        {currentStep !== 3 && (
          <div className={styles.backLink}>
            <Link to="/login">
              <span className="material-symbols-outlined">arrow_back</span>
              返回登录
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
