import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, Button, App } from 'antd';
import { InfoCircleOutlined, ThunderboltOutlined, SyncOutlined } from '@ant-design/icons';
import {
  getAiConfig,
  updateAiConfig,
  getAiModels,
  testAiConnection,
  AiConfig,
  AiModel,
} from '@/services/cloudService';

const { TextArea } = Input;

const DEFAULT_BASE_URL = 'https://api.xiaomimimo.com/v1';
const DEFAULT_SYSTEM_PROMPT = `你是一个专业的企业集采商城AI导购助手。你的职责是：
1. 理解用户的采购需求
2. 根据需求搜索匹配的商品
3. 给出专业的采购建议和商品推荐
请用简洁友好的语言回复，推荐商品时说明推荐理由。`;

const FALLBACK_MODELS: AiModel[] = [
  { id: 'mimo-v2.5-pro', name: 'mimo-v2.5-pro' },
  { id: 'mimo-v2.5', name: 'mimo-v2.5' },
  { id: 'mimo-v2-flash', name: 'mimo-v2-flash' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const AiConfigModal: React.FC<Props> = ({ open, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [models, setModels] = useState<AiModel[]>(FALLBACK_MODELS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setLoading(true);
      getAiConfig()
        .then((res) => {
          const config: AiConfig = res.data;
          form.setFieldsValue({
            apiKey: config.apiKey || '',
            baseUrl: config.baseUrl || DEFAULT_BASE_URL,
            model: config.model || undefined,
            systemPrompt: config.systemPrompt || '',
          });
        })
        .catch(() => {
          form.resetFields();
          form.setFieldsValue({ baseUrl: DEFAULT_BASE_URL });
        })
        .finally(() => setLoading(false));
    }
  }, [open, form]);

  const handleFetchModels = async () => {
    const apiKey = form.getFieldValue('apiKey');
    const baseUrl = form.getFieldValue('baseUrl');

    if (!apiKey) {
      message.warning('请先填写 API Key');
      return;
    }

    setFetchingModels(true);
    try {
      const res = await getAiModels({ apiKey, baseUrl });
      if (res.data && res.data.length > 0) {
        setModels(res.data);
        message.success(`获取到 ${res.data.length} 个可用模型`);
      } else {
        setModels(FALLBACK_MODELS);
        message.info('未获取到模型列表，已使用默认列表');
      }
    } catch {
      setModels(FALLBACK_MODELS);
      message.warning('获取模型列表失败，已使用默认列表');
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTest = async () => {
    const apiKey = form.getFieldValue('apiKey');
    const baseUrl = form.getFieldValue('baseUrl');
    const model = form.getFieldValue('model');

    if (!apiKey) {
      message.warning('请先填写 API Key');
      return;
    }
    if (!model) {
      message.warning('请先选择模型');
      return;
    }

    setTesting(true);
    try {
      const res = await testAiConnection({ apiKey, baseUrl, model });
      message.success(res.message || '连接成功');
    } catch (e: any) {
      message.error(e?.message || '连接测试失败');
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      await updateAiConfig({
        provider: 'mimo',
        apiKey: values.apiKey,
        baseUrl: values.baseUrl,
        model: values.model,
        systemPrompt: values.systemPrompt || '',
      });
      message.success('AI 配置已保存');
      onSuccess();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error(e?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="小米 MiMo AI 配置"
      open={open}
      onCancel={onClose}
      width={580}
      className="cloud-config-modal"
      footer={
        <div className="modal-footer-actions">
          <Button
            className="test-btn"
            icon={<ThunderboltOutlined />}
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
      loading={loading}
    >
      <div className="modal-hint">
        <InfoCircleOutlined className="hint-icon" />
        <span className="hint-text">
          MiMo 兼容 OpenAI API 协议。请在小米 AI 开放平台获取 API Key。配置完成后可用于商城智能导购。
        </span>
      </div>

      <Form form={form} layout="vertical" initialValues={{ baseUrl: DEFAULT_BASE_URL }}>
        <Form.Item
          name="apiKey"
          label="API KEY"
          rules={[{ required: true, message: '请输入 API Key' }]}
        >
          <Input.Password
            placeholder="输入 API Key (sk-...)"
            autoComplete="off"
          />
        </Form.Item>

        <Form.Item
          name="baseUrl"
          label="BASE URL"
          rules={[{ required: true, message: '请输入 Base URL' }]}
        >
          <Input placeholder="https://api.xiaomimimo.com/v1" />
        </Form.Item>

        <Form.Item label="模型选择" required>
          <div style={{ display: 'flex', gap: 8 }}>
            <Form.Item
              name="model"
              noStyle
              rules={[{ required: true, message: '请选择模型' }]}
            >
              <Select
                placeholder="选择模型"
                options={models.map((m) => ({ label: m.name, value: m.id }))}
                style={{ flex: 1 }}
                showSearch
                allowClear
              />
            </Form.Item>
            <Button
              icon={<SyncOutlined spin={fetchingModels} />}
              onClick={handleFetchModels}
              loading={fetchingModels}
            >
              获取模型列表
            </Button>
          </div>
        </Form.Item>

        <Form.Item
          name="systemPrompt"
          label="系统提示词 (可选)"
        >
          <TextArea
            rows={4}
            placeholder={DEFAULT_SYSTEM_PROMPT}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default AiConfigModal;
