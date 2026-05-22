import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Button, App, Space } from 'antd';
import { EyeInvisibleOutlined, EyeOutlined, SendOutlined } from '@ant-design/icons';
import { updateSmsConfig, SmsConfig } from '@/services/cloudService';

interface Props {
  open: boolean;
  initialValues?: SmsConfig;
  onClose: () => void;
  onSuccess: () => void;
}

const SmsConfigModal: React.FC<Props> = ({ open, initialValues, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialValues) {
        form.setFieldsValue(initialValues);
      } else {
        form.resetFields();
      }
    }
  }, [open, initialValues, form]);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      await updateSmsConfig({ config: values });
      message.success('SMS 配置已保存');
      onSuccess();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error(e?.response?.data?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleTestSend = () => {
    message.info('测试发送功能待实现');
  };

  return (
    <Modal
      title="SMS 短信服务配置"
      open={open}
      onCancel={onClose}
      width={520}
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <Button
            icon={<SendOutlined />}
            onClick={handleTestSend}
          >
            测试发送
          </Button>
          <Space>
            <Button onClick={onClose}>取消</Button>
            <Button type="primary" onClick={handleSave} loading={saving}>
              保存
            </Button>
          </Space>
        </div>
      }
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
      >
        <Form.Item
          name="accessKeyId"
          label="AccessKey ID"
          rules={[{ required: true, message: '请输入 AccessKey ID' }]}
        >
          <Input placeholder="请输入 AccessKey ID" />
        </Form.Item>

        <Form.Item
          name="accessKeySecret"
          label="AccessKey Secret"
          rules={[{ required: true, message: '请输入 AccessKey Secret' }]}
        >
          <Input.Password
            placeholder="请输入 AccessKey Secret"
            iconRender={(visible) => (visible ? <EyeOutlined /> : <EyeInvisibleOutlined />)}
          />
        </Form.Item>

        <Form.Item
          name="signName"
          label="签名名称"
          rules={[{ required: true, message: '请输入签名名称' }]}
          extra="在阿里云短信控制台创建的签名"
        >
          <Input placeholder="请输入短信签名" />
        </Form.Item>

        <Form.Item
          name="templateCode"
          label="模板 Code"
          rules={[{ required: true, message: '请输入模板 Code' }]}
          extra="在阿里云短信控制台创建的模板编号"
        >
          <Input placeholder="例如: SMS_123456789" />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default SmsConfigModal;
