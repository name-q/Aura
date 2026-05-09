import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Upload, message } from 'antd';
import { CameraOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useUserStore } from '@/stores/user';
import './index.less';

const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, setUser } = useUserStore();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const handleSave = async (values: Record<string, string>) => {
    setSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (user) {
      setUser({ ...user, ...values });
    }
    setSaving(false);
    message.success('资料已更新');
    navigate('/account');
  };

  return (
    <div className="profile-page">
      <div className="profile-header">
        <button className="back-btn" onClick={() => navigate('/account')}>
          <ArrowLeftOutlined />
        </button>
        <h2 className="profile-title">编辑资料</h2>
      </div>

      <div className="profile-content">
        {/* Avatar Section */}
        <div className="profile-avatar-section">
          <div className="avatar-wrapper">
            <div className="avatar-display">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.nickname} />
              ) : (
                <span>{user?.nickname?.charAt(0) || 'U'}</span>
              )}
            </div>
            <Upload
              showUploadList={false}
              accept="image/*"
              beforeUpload={() => {
                message.info('头像上传功能开发中');
                return false;
              }}
            >
              <button className="avatar-upload-btn">
                <CameraOutlined />
              </button>
            </Upload>
          </div>
          <p className="avatar-hint">点击更换头像</p>
        </div>

        {/* Form */}
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            nickname: user?.nickname,
            company: user?.company,
            companyAddress: user?.companyAddress,
            contactName: user?.contactName,
            contactPhone: user?.contactPhone,
            email: user?.email,
          }}
          onFinish={handleSave}
          className="profile-form"
        >
          <div className="form-section">
            <h3 className="form-section-title">企业信息</h3>
            <Form.Item
              label="企业名称"
              name="company"
              rules={[{ required: true, message: '请输入企业名称' }]}
            >
              <Input placeholder="请输入企业名称" />
            </Form.Item>
            <Form.Item
              label="企业地址"
              name="companyAddress"
            >
              <Input placeholder="请输入企业地址" />
            </Form.Item>
          </div>

          <div className="form-section">
            <h3 className="form-section-title">联系人信息</h3>
            <div className="form-row">
              <Form.Item
                label="联系人姓名"
                name="contactName"
                rules={[{ required: true, message: '请输入联系人姓名' }]}
              >
                <Input placeholder="请输入联系人姓名" />
              </Form.Item>
              <Form.Item
                label="联系电话"
                name="contactPhone"
                rules={[{ required: true, message: '请输入联系电话' }]}
              >
                <Input placeholder="请输入联系电话" />
              </Form.Item>
            </div>
            <Form.Item
              label="邮箱"
              name="email"
              rules={[{ type: 'email', message: '请输入有效的邮箱地址' }]}
            >
              <Input placeholder="请输入邮箱地址" />
            </Form.Item>
            <Form.Item
              label="昵称"
              name="nickname"
              rules={[{ required: true, message: '请输入昵称' }]}
            >
              <Input placeholder="请输入昵称" />
            </Form.Item>
          </div>

          <div className="form-actions">
            <Button onClick={() => navigate('/account')}>取消</Button>
            <Button type="primary" htmlType="submit" loading={saving}>
              保存修改
            </Button>
          </div>
        </Form>
      </div>
    </div>
  );
};

export default ProfilePage;
