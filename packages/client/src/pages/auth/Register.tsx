import React from 'react';
import { Link } from 'react-router-dom';
import styles from './Register.module.less';

const Register: React.FC = () => {

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: implement registration logic
  };

  return (
    <main className={styles.main}>
      {/* Left Side: Brand Image */}
      <div className={styles.brandSide}>
        <img
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuAjWEdpgtHW2mdpvVpWBKj3-eAm31hKhdPBK4-nmLKiy_3ylbWwP1ZRFLcSGTpsdWqgUryW12RV8HWZX9hub2tF2bYfz059s-VAqk_gjtZALo4YZ0aGUTi0QlExeQ-_flrlRAwXchW0pCcGZ4J9c_JVXla8rOobnvUJW-cqbd1xKbGMFd8Qupa9_G74mYDkAnXwQC5MPi5kzezOODGARNKwEvxH7TbnDX1HqxKBX5dkNWFfyg92ogjvdIif9O0SKwCoCANvyBI6DhA"
          alt="Aura 品牌概念"
          className={styles.brandImage}
        />
        <div className={styles.brandOverlay} />
        <div className={styles.brandContent}>
          <h2 className={styles.brandTitle}>提升您的采购体验。</h2>
          <p className={styles.brandDesc}>加入 Aura 灵光商城，体验无缝的高端企业采购。</p>
        </div>
      </div>

      {/* Right Side: Registration Form */}
      <div className={styles.formSide}>
        <div className={styles.formWrapper}>
          <div className={styles.header}>
            <h1 className={styles.title}>创建账号</h1>
            <p className={styles.subtitle}>注册以获取企业级解决方案。</p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            {/* Account Details */}
            <div className={styles.fields}>
              <div className={styles.field}>
                <label htmlFor="reg-phone" className={styles.label}>手机号码</label>
                <input
                  id="reg-phone"
                  type="tel"
                  placeholder="请输入手机号"
                  required
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="reg-code" className={styles.label}>验证码</label>
                <div className={styles.codeInput}>
                  <input
                    id="reg-code"
                    type="text"
                    placeholder="6位验证码"
                    required
                    className={styles.input}
                  />
                  <button type="button" className={styles.codeBtn}>
                    发送验证码
                  </button>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="reg-password" className={styles.label}>设置密码</label>
                <input
                  id="reg-password"
                  type="password"
                  placeholder="创建一个强度高的密码"
                  required
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="reg-confirm" className={styles.label}>确认密码</label>
                <input
                  id="reg-confirm"
                  type="password"
                  placeholder="再次输入密码"
                  required
                  className={styles.input}
                />
              </div>
            </div>

            {/* Divider */}
            <hr className={styles.divider} />

            {/* Enterprise Information */}
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>企业信息</h3>
              <div className={styles.fields}>
                <div className={styles.field}>
                  <label htmlFor="enterprise-name" className={styles.label}>企业名称</label>
                  <input
                    id="enterprise-name"
                    type="text"
                    placeholder="企业工商注册全称"
                    required
                    className={styles.input}
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="credit-code" className={styles.label}>统一社会信用代码</label>
                  <input
                    id="credit-code"
                    type="text"
                    placeholder="18位信用代码"
                    required
                    className={styles.input}
                  />
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className={styles.submitSection}>
              <button type="submit" className={styles.submitBtn}>
                立即注册
              </button>
            </div>

            {/* Agreement */}
            <p className={styles.agreement}>
              注册即表示您同意我们的{' '}
              <Link to="/terms">服务条款</Link> 和{' '}
              <Link to="/privacy">隐私政策</Link>。
            </p>
          </form>

          {/* Login Link */}
          <div className={styles.loginLink}>
            <p>
              已有账号？{' '}
              <Link to="/login">立即登录</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Register;
