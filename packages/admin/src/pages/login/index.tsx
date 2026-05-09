import React, { useState } from 'react';
import { Form, Input, Button, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { login } from '@/services/auth';
import { useAuthStore } from '@/stores/useAuthStore';
import './index.less';

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const handleSubmit = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      const res = await login(values);
      setAuth(res.data.token, res.data.user);
      message.success('登录成功');
      navigate('/dashboard');
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-left">
          <div className="brand-content">
            <h1 className="brand-title">Aura</h1>
            <p className="brand-subtitle">灵光集采商城</p>
            <p className="brand-desc">
              Evolving enterprise procurement<br />
              from workflows to intelligence.
            </p>
          </div>
        </div>
        <div className="login-right">
          <div className="login-form-wrapper">
            <div className="login-header">
              <img src="/logo.png" alt="Aura" className="login-logo" />
              <h2>欢迎回来</h2>
              <p>请登录您的管理员账号</p>
            </div>
            <Form
              name="login"
              onFinish={handleSubmit}
              size="large"
              autoComplete="off"
            >
              <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
                <Input prefix={<UserOutlined />} placeholder="用户名" />
              </Form.Item>
              <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
                <Input.Password prefix={<LockOutlined />} placeholder="密码" />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit" loading={loading} block>
                  登录
                </Button>
              </Form.Item>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
