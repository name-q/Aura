import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Switch, Button, App } from 'antd';
import { EyeInvisibleOutlined, EyeOutlined, InfoCircleOutlined, ApiOutlined } from '@ant-design/icons';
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
        form.setFieldsValue({ internal: false });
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
      if (e.errorFields) return;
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
      title="阿里云 OSS 配置"
      open={open}
      onCancel={onClose}
      width={560}
      className="cloud-config-modal"
      footer={
        <div className="modal-footer-actions">
          <Button
            className="test-btn"
            icon={<ApiOutlined />}
            onClick={handleTest}
            loading={testing}
          >
            测试连接
          </Button>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" onClick={handleSave} loading={saving}>
            保存配置
          </Button>
        </div>
      }
      destroyOnHidden
    >
      <div className="modal-hint">
        <InfoCircleOutlined className="hint-icon" />
        <span className="hint-text">
          输入您的 AccessKey ID 和 Secret 以允许系统上传和管理媒体资源。建议使用具有 OSS 读写权限的 RAM 子账号。
        </span>
      </div>

      <Form
        form={form}
        layout="vertical"
        initialValues={{ internal: false }}
      >
        <Form.Item
          name="accessKeyId"
          label="ACCESSKEY ID"
          rules={[{ required: true, message: '请输入 AccessKey ID' }]}
        >
          <Input placeholder="输入 AccessKey ID" />
        </Form.Item>

        <Form.Item
          name="accessKeySecret"
          label="ACCESSKEY SECRET"
          rules={[{ required: true, message: '请输入 AccessKey Secret' }]}
        >
          <Input.Password
            placeholder="输入 AccessKey Secret"
            iconRender={(visible) => (visible ? <EyeOutlined /> : <EyeInvisibleOutlined />)}
          />
        </Form.Item>

        <div className="form-row">
          <Form.Item
            name="endpoint"
            label="ENDPOINT (地域节点)"
            rules={[{ required: true, message: '请输入 Endpoint' }]}
          >
            <Input placeholder="oss-cn-hangzhou.aliyuncs.com" />
          </Form.Item>

          <Form.Item
            name="bucket"
            label="BUCKET NAME (存储空间)"
            rules={[{ required: true, message: '请输入 Bucket 名称' }]}
          >
            <Input placeholder="aura-enterprise-assets" />
          </Form.Item>
        </div>

        <Form.Item
          name="prefix"
          label="存储目录前缀 (可选)"
        >
          <Input placeholder="例如: aura-mall/" />
        </Form.Item>

        <Form.Item
          name="customDomain"
          label="自定义域名 (可选)"
          extra="配置 CDN 加速域名后，图片将通过该域名访问"
        >
          <Input placeholder="例如: cdn.example.com" />
        </Form.Item>

        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          padding: '16px 0',
          borderTop: '1px solid #e2e2e2',
          marginTop: 8
        }}>
          <div>
            <div style={{ fontSize: 14, color: '#1b1b1b', fontWeight: 500 }}>内网访问 (Internal Network Access)</div>
            <div style={{ fontSize: 13, color: '#5e5e63', marginTop: 4 }}>
              如果应用部署在阿里云同地域 ECS 上，启用此项可节省流量费用并提升速度。
            </div>
          </div>
          <Form.Item name="internal" valuePropName="checked" noStyle>
            <Switch size="small" />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};

export default OssConfigModal;
