import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './Login.module.less';

type LoginTab = 'phone' | 'password';

const Login: React.FC = () => {
  const [activeTab, setActiveTab] = useState<LoginTab>('phone');
  const [rememberMe, setRememberMe] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: implement login logic
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>欢迎回来</h1>
          <p className={styles.subtitle}>登录以继续访问 Aura (灵光) 商城。</p>
        </div>

        {/* Tab Navigation */}
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === 'phone' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('phone')}
            type="button"
          >
            手机登录
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'password' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('password')}
            type="button"
          >
            密码登录
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          {activeTab === 'phone' ? (
            <div className={styles.fields}>
              {/* Phone Number */}
              <div className={styles.field}>
                <label htmlFor="phone" className={styles.label}>手机号码</label>
                <div className={styles.phoneInput}>
                  <span className={styles.phonePrefix}>+86</span>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    placeholder="请输入您的手机号码"
                    required
                    className={styles.input}
                  />
                </div>
              </div>
              {/* Verification Code */}
              <div className={styles.field}>
                <label htmlFor="code" className={styles.label}>验证码</label>
                <div className={styles.codeInput}>
                  <input
                    id="code"
                    name="code"
                    type="text"
                    placeholder="6位验证码"
                    required
                    className={styles.input}
                  />
                  <button type="button" className={styles.codeBtn}>
                    获取验证码
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.fields}>
              {/* Email/Phone */}
              <div className={styles.field}>
                <label htmlFor="account" className={styles.label}>邮箱 / 手机号</label>
                <input
                  id="account"
                  name="account"
                  type="text"
                  placeholder="请输入邮箱或手机号"
                  required
                  className={styles.input}
                />
              </div>
              {/* Password */}
              <div className={styles.field}>
                <label htmlFor="password" className={styles.label}>密码</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="请输入密码"
                  required
                  className={styles.input}
                />
              </div>
            </div>
          )}

          {/* Actions Row */}
          <div className={styles.actionsRow}>
            <label className={styles.remember}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>记住我</span>
            </label>
            <Link to="/forgot-password" className={styles.forgotLink}>
              忘记密码？
            </Link>
          </div>

          {/* Submit */}
          <button type="submit" className={styles.submitBtn}>
            登录
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
        </form>

        {/* Register Link */}
        <div className={styles.registerLink}>
          <p>
            还没有账号？{' '}
            <Link to="/register">立即注册</Link>
          </p>
        </div>

        {/* Alternative Login */}
        <div className={styles.altLogin}>
          <p className={styles.altLoginLabel}>或使用以下方式继续</p>
          <div className={styles.altLoginBtns}>
            <button type="button" className={styles.altBtn} aria-label="邮箱登录">
              <span className="material-symbols-outlined">mail</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
