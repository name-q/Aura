import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Switch, Button, App, Space } from 'antd';
import { EyeInvisibleOutlined, EyeOutlined, ApiOutlined } from '@ant-design/icons';
import { updateOssConfig, testOssConnection, OssConfig } from '@/services/cloudService';

interface Props {
  open: boolean;
  initialValues?: OssConfig;
  onClose: () => void;
  onSuccess: () => void;
}

const OssConfigModal: React.FC<Props> = ({ open, initialValues, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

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
      await updateOssConfig({ config: values });
      message.success('OSS 配置已保存');
      onSuccess();
    } catch (e: any) {
      if (e.errorFields) return; // 表单验证错误
      message.error(e?.response?.data?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    try {
      const values = await form.validateFields();
      setTesting(true);
      const res = await testOssConnection(values);
      const resData = res?.data || res;
      if (resData?.data?.success || resData?.success) {
        message.success('连接测试成功');
      } else {
        message.error(resData?.message || resData?.data?.message || '连接测试失败');
      }
    } catch (e: any) {
      if (e.errorFields) return;
      message.error(e?.response?.data?.message || '连接测试失败');
    } finally {
      setTesting(false);
    }
  };

  return (
    <Modal
      title="OSS 对象存储配置"
      open={open}
      onCancel={onClose}
      width={520}
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <Button
            icon={<ApiOutlined />}
            onClick={handleTest}
            loading={testing}
          >
            测试连接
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
        initialValues={{ internal: false }}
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
          name="endpoint"
          label="Endpoint (地域节点)"
          rules={[{ required: true, message: '请输入 Endpoint' }]}
          extra="例如: oss-cn-hangzhou.aliyuncs.com"
        >
          <Input placeholder="oss-cn-hangzhou.aliyuncs.com" />
        </Form.Item>

        <Form.Item
          name="bucket"
          label="Bucket Name"
          rules={[{ required: true, message: '请输入 Bucket Name' }]}
        >
          <Input placeholder="请输入 Bucket 名称" />
        </Form.Item>

        <Form.Item
          name="internal"
          label="内网访问"
          valuePropName="checked"
          extra="开启后使用内网 Endpoint 访问 OSS，可降低流量费用（需服务器与 OSS 同地域）"
        >
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default OssConfigModal;
