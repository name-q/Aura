import React, { useState, useEffect } from 'react';
import {
  Modal, Form, Input, Select, Button, App, InputNumber,
  Upload, Avatar, Divider, Space, Tag,
} from 'antd';
import {
  InfoCircleOutlined, ThunderboltOutlined, SyncOutlined,
  PlusOutlined, UserOutlined, UploadOutlined, DeleteOutlined,
} from '@ant-design/icons';
import {
  getAiConfig,
  updateAiConfig,
  getAiModels,
  testAiConnection,
  AiConfig,
  AiModel,
} from '@/services/cloudService';
import type { UploadProps } from 'antd/es/upload';
import { uploadImage } from '@/services/product';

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
  const [avatarUrl, setAvatarUrl] = useState('');
  const [questions, setQuestions] = useState<string[]>([]);
  const [questionInput, setQuestionInput] = useState('');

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
            maxRounds: config.maxRounds || 20,
            rateLimitMax: config.rateLimitMax || 10,
            rateLimitWindow: config.rateLimitWindow || 60,
          });
          setAvatarUrl(config.avatar || '');
          setQuestions(config.suggestedQuestions || []);
        })
        .catch(() => {
          form.resetFields();
          form.setFieldsValue({ baseUrl: DEFAULT_BASE_URL, maxRounds: 20, rateLimitMax: 10, rateLimitWindow: 60 });
          setAvatarUrl('');
          setQuestions([]);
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

  const handleAvatarUpload: UploadProps['customRequest'] = async (options) => {
    const file = options.file as File;
    try {
      const res: any = await uploadImage(file);
      const url = res?.data?.url;
      if (url) {
        setAvatarUrl(url);
        message.success('头像上传成功');
        options.onSuccess?.(res, new XMLHttpRequest());
      } else {
        message.error('头像上传失败');
        options.onError?.(new Error('上传失败'));
      }
    } catch (e: any) {
      message.error(e.message || '头像上传失败');
      options.onError?.(e);
    }
  };

  const handleAddQuestion = () => {
    const q = questionInput.trim();
    if (!q) return;
    if (questions.length >= 6) {
      message.warning('最多添加 6 个推荐问题');
      return;
    }
    if (questions.includes(q)) {
      message.warning('该问题已存在');
      return;
    }
    setQuestions([...questions, q]);
    setQuestionInput('');
  };

  const handleRemoveQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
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
        avatar: avatarUrl,
        suggestedQuestions: questions,
        maxRounds: values.maxRounds,
        rateLimitMax: values.rateLimitMax,
        rateLimitWindow: values.rateLimitWindow,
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
      width={640}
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

      <Form
        form={form}
        layout="vertical"
        initialValues={{ baseUrl: DEFAULT_BASE_URL, maxRounds: 20, rateLimitMax: 10, rateLimitWindow: 60 }}
      >
        {/* === 基础连接配置 === */}
        <Form.Item
          name="apiKey"
          label="API KEY"
          rules={[{ required: true, message: '请输入 API Key' }]}
        >
          <Input.Password placeholder="输入 API Key (sk-...)" autoComplete="off" />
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

        <Form.Item name="systemPrompt" label="系统提示词 (可选)">
          <TextArea rows={4} placeholder={DEFAULT_SYSTEM_PROMPT} />
        </Form.Item>

        <Divider>对话体验配置</Divider>

        {/* === AI 头像 === */}
        <Form.Item label="AI 头像" style={{ marginBottom: 20 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '12px 16px',
            background: '#fafafa',
            borderRadius: 8,
            border: '1px solid #f0f0f0',
          }}>
            <Avatar
              size={48}
              src={avatarUrl || undefined}
              icon={!avatarUrl ? <UserOutlined /> : undefined}
              style={{ flexShrink: 0 }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, color: '#666', marginBottom: 4 }}>
                C端对话界面中 AI 的头像，建议正方形图片
              </div>
              <Space size={8}>
                <Upload
                  showUploadList={false}
                  accept="image/*"
                  customRequest={handleAvatarUpload}
                >
                  <Button icon={<UploadOutlined />} size="small" type="primary" ghost>
                    {avatarUrl ? '更换头像' : '上传头像'}
                  </Button>
                </Upload>
                {avatarUrl && (
                  <Button
                    size="small"
                    icon={<DeleteOutlined />}
                    danger
                    onClick={() => setAvatarUrl('')}
                  >
                    移除
                  </Button>
                )}
              </Space>
            </div>
          </div>
        </Form.Item>

        {/* === 推荐问题 === */}
        <Form.Item label="推荐问题" style={{ marginBottom: 20 }}>
          <div style={{
            padding: '12px 16px',
            background: '#fafafa',
            borderRadius: 8,
            border: '1px solid #f0f0f0',
          }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: questions.length > 0 ? 10 : 0 }}>
              <Input
                placeholder="输入推荐问题后按回车添加"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                onPressEnter={handleAddQuestion}
                disabled={questions.length >= 6}
                style={{ flex: 1 }}
              />
              <Button
                icon={<PlusOutlined />}
                onClick={handleAddQuestion}
                disabled={questions.length >= 6 || !questionInput.trim()}
                type="primary"
                ghost
                size="middle"
              >
                添加
              </Button>
            </div>
            {questions.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {questions.map((q, i) => (
                  <Tag
                    key={i}
                    closable
                    onClose={() => handleRemoveQuestion(i)}
                    color="blue"
                    style={{ padding: '2px 8px', fontSize: 13 }}
                  >
                    {q}
                  </Tag>
                ))}
              </div>
            )}
            <div style={{ fontSize: 12, color: '#999', marginTop: 8 }}>
              用户打开 AI 对话时展示的快捷问题，帮助引导用户提问（最多 6 个）
            </div>
          </div>
        </Form.Item>

        {/* === 对话轮数 === */}
        <Form.Item
          name="maxRounds"
          label="单次对话最大轮数"
          tooltip="每次用户发送消息算一轮，达到上限后需开启新对话"
        >
          <InputNumber min={5} max={100} step={5} style={{ width: 200 }} addonAfter="轮" />
        </Form.Item>

        <Divider>限流配置</Divider>

        {/* === 限流 === */}
        <Form.Item label="请求频率限制" style={{ marginBottom: 0 }}>
          <Space size={12} align="start">
            <Form.Item
              name="rateLimitWindow"
              label="时间窗口"
              tooltip="限流的时间窗口（秒）"
            >
              <InputNumber min={10} max={3600} step={10} style={{ width: 140 }} addonAfter="秒" />
            </Form.Item>
            <Form.Item
              name="rateLimitMax"
              label="最大请求数"
              tooltip="在时间窗口内每个用户允许的最大请求次数"
            >
              <InputNumber min={1} max={1000} step={5} style={{ width: 140 }} addonAfter="次" />
            </Form.Item>
          </Space>
          <div style={{ color: '#999', fontSize: 12, marginTop: -12 }}>
            每个用户在时间窗口内最多发送的消息数，超出后需等待窗口重置
          </div>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default AiConfigModal;
