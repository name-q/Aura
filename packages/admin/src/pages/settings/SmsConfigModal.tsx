import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, InputNumber, Button, App, Divider } from 'antd';
import { EyeInvisibleOutlined, EyeOutlined, InfoCircleOutlined, SendOutlined } from '@ant-design/icons';
import { updateSmsConfig, testSmsSend, SmsConfig } from '@/services/cloudService';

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
  const [testing, setTesting] = useState(false);
  const [testPhone, setTestPhone] = useState('');

  useEffect(() => {
    if (open) {
      if (initialValues) {
        form.setFieldsValue({
          ...initialValues,
          codeExpiry: initialValues.codeExpiry || 5,
          sendInterval: initialValues.sendInterval || 60,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({ codeExpiry: 5, sendInterval: 60 });
      }
      setTestPhone('');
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

  const handleTest = async () => {
    if (!testPhone) {
      message.warning('请输入测试手机号');
      return;
    }
    if (!/^1\d{10}$/.test(testPhone)) {
      message.warning('请输入正确的手机号');
      return;
    }
    // 先校验配置表单是否填完
    try {
      await form.validateFields();
    } catch (e: any) {
      if (e.errorFields) {
        message.warning('请先完成短信配置');
        return;
      }
    }
    setTesting(true);
    try {
      const res = await testSmsSend(testPhone);
      const resData = res?.data || res;
      if (resData?.code === 0 || resData?.data?.success || resData?.success) {
        message.success('测试短信已发送至 ' + testPhone);
      } else {
        message.error(resData?.message || resData?.data?.message || '测试发送失败');
      }
    } catch (e: any) {
      message.error(e?.response?.data?.message || '测试发送失败');
    } finally {
      setTesting(false);
    }
  };

  return (
    <Modal
      title="阿里云短信配置"
      open={open}
      onCancel={onClose}
      width={560}
      className="cloud-config-modal"
      footer={
        <div className="modal-footer-actions">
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
          请在阿里云控制台的<strong>访问控制 (RAM)</strong>中获取您的 AccessKey 凭证。建议为商城系统创建一个具有仅限 SMS 权限的子账号。
        </span>
      </div>

      <Form
        form={form}
        layout="vertical"
        initialValues={{ codeExpiry: 5, sendInterval: 60 }}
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
            name="signName"
            label="签名名称 (SIGN NAME)"
            rules={[{ required: true, message: '请输入签名名称' }]}
            extra="必须与审核通过的签名一致"
          >
            <Input placeholder="例如: Aura商城" />
          </Form.Item>

          <Form.Item
            name="templateCode"
            label="模板 CODE"
            rules={[{ required: true, message: '请输入模板 Code' }]}
          >
            <Input placeholder="例如: SMS_123456789" />
          </Form.Item>
        </div>

        <div className="form-row">
          <Form.Item
            name="codeExpiry"
            label="验证码有效期"
            extra="单位: 分钟"
          >
            <InputNumber min={1} max={30} style={{ width: '100%' }} addonAfter="分钟" />
          </Form.Item>

          <Form.Item
            name="sendInterval"
            label="发送频率限制"
            extra="单位: 秒"
          >
            <InputNumber min={30} max={300} style={{ width: '100%' }} addonAfter="秒" />
          </Form.Item>
        </div>

        <Divider style={{ margin: '16px 0 12px' }} />

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Input
            placeholder="输入测试手机号"
            value={testPhone}
            onChange={(e) => setTestPhone(e.target.value)}
            style={{ flex: 1 }}
            maxLength={11}
          />
          <Button
            icon={<SendOutlined />}
            onClick={handleTest}
            loading={testing}
          >
            测试发送
          </Button>
        </div>
        <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
          保存配置后，输入手机号发送测试短信验证配置是否正确
        </div>
      </Form>
    </Modal>
  );
};

export default SmsConfigModal;
