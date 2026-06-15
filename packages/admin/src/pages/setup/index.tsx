import React, { useState } from 'react';
import { Form, Input, Button, message, Steps } from 'antd';
import { UserOutlined, LockOutlined, SmileOutlined, SafetyOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import request from '@/services/request';
import './index.less';

const SetupPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [form] = Form.useForm();

  const handleSubmit = async (values: { username: string; password: string; confirmPassword: string; realName?: string }) => {
    if (values.password !== values.confirmPassword) {
      message.error('两次输入的密码不一致');
      return;
    }
    setLoading(true);
    try {
      const res = await request.post<unknown, { data: { token: string; user: any } }>('/setup/initialize', {
        username: values.username,
        password: values.password,
        realName: values.realName,
      });
      setAuth(res.data.token, res.data.user);
      message.success('🎉 初始化成功，欢迎使用 Aura！');
      navigate('/dashboard');
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : '初始化失败');
    } finally {
      setLoading(false);
    }
  };

  const LogoIcon = () => (
    <img src="/logo.png" alt="Aura" style={{ width: 18, height: 18, objectFit: 'contain' }} />
  );

  const steps = [
    { title: '欢迎', icon: <LogoIcon /> },
    { title: '设置账号', icon: <SafetyOutlined /> },
    { title: '完成', icon: <SmileOutlined /> },
  ];

  return (
    <div className="setup-page">
      <div className="setup-container">
        <div className="setup-left">
          <div className="brand-content">
            <h1 className="brand-title">Aura</h1>
            <p className="brand-subtitle">灵光集采商城</p>
            <p className="brand-desc">
              欢迎部署 Aura 商城系统<br />
              请完成初始化设置
            </p>
            <div className="setup-features">
              <div className="feature-item">
                <span className="feature-dot" />
                <span>设置超级管理员账号</span>
              </div>
              <div className="feature-item">
                <span className="feature-dot" />
                <span>初始化完成后自动登录</span>
              </div>
              <div className="feature-item">
                <span className="feature-dot" />
                <span>锁文件机制防止重复初始化</span>
              </div>
            </div>
          </div>
        </div>
        <div className="setup-right">
          <div className="setup-form-wrapper">
            <Steps
              current={currentStep}
              items={steps}
              size="small"
              className="setup-steps"
            />

            {currentStep === 0 && (
              <div className="welcome-section">
                <div className="welcome-icon">
                  <img src="/logo.png" alt="Aura" style={{ width: 64, height: 64, objectFit: 'contain' }} />
                </div>
                <h2>欢迎使用 Aura</h2>
                <p>这是首次部署，需要创建超级管理员账号。<br />该账号拥有系统所有权限。</p>
                <Button type="primary" size="large" block onClick={() => setCurrentStep(1)}>
                  开始设置
                </Button>
              </div>
            )}

            {currentStep === 1 && (
              <div className="form-section">
                <h2>创建管理员账号</h2>
                <p>请设置您的超级管理员账号信息</p>
                <Form
                  form={form}
                  name="setup"
                  onFinish={(values) => {
                    setCurrentStep(2);
                    handleSubmit(values);
                  }}
                  size="large"
                  autoComplete="off"
                  layout="vertical"
                >
                  <Form.Item
                    name="username"
                    label="用户名"
                    rules={[
                      { required: true, message: '请输入用户名' },
                      { min: 3, message: '用户名至少 3 个字符' },
                    ]}
                  >
                    <Input prefix={<UserOutlined />} placeholder="管理员用户名" />
                  </Form.Item>
                  <Form.Item name="realName" label="显示名称">
                    <Input prefix={<SmileOutlined />} placeholder="可选，用于界面显示" />
                  </Form.Item>
                  <Form.Item
                    name="password"
                    label="密码"
                    rules={[
                      { required: true, message: '请输入密码' },
                      { min: 6, message: '密码至少 6 位' },
                    ]}
                  >
                    <Input.Password prefix={<LockOutlined />} placeholder="设置密码" />
                  </Form.Item>
                  <Form.Item
                    name="confirmPassword"
                    label="确认密码"
                    rules={[
                      { required: true, message: '请确认密码' },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          if (!value || getFieldValue('password') === value) {
                            return Promise.resolve();
                          }
                          return Promise.reject(new Error('两次密码不一致'));
                        },
                      }),
                    ]}
                  >
                    <Input.Password prefix={<LockOutlined />} placeholder="再次输入密码" />
                  </Form.Item>
                  <Form.Item>
                    <Button type="primary" htmlType="submit" loading={loading} block>
                      完成初始化
                    </Button>
                  </Form.Item>
                  <Button type="link" block onClick={() => setCurrentStep(0)}>
                    返回
                  </Button>
                </Form>
              </div>
            )}

            {currentStep === 2 && (
              <div className="complete-section">
                <div className="welcome-icon">
                  <img src="/logo.png" alt="Aura" style={{ width: 64, height: 64, objectFit: 'contain' }} />
                </div>
                <h2>正在初始化...</h2>
                <p>请稍候，正在创建管理员账号</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SetupPage;
