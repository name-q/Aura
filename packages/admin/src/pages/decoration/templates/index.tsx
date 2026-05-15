import React, { useState, useEffect, useCallback } from 'react';
import { Input, Button, Modal, Form, message, Pagination, Popconfirm, Empty, Spin, Tag } from 'antd';
import {
  SearchOutlined,
  PlusOutlined,
  CopyOutlined,
  DeleteOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import {
  getTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  applyTemplate,
  duplicateTemplate,
  type HomeTemplate,
} from '@/services/template';
import { getPageConfigs } from '@/services/decoration';
import PhonePreview from '../components/PhonePreview';
import type { DecorationModule } from '../types';
import './index.less';

const DecorationTemplates: React.FC = () => {
  const [templates, setTemplates] = useState<HomeTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(9);
  const [keyword, setKeyword] = useState('');
  const [searchValue, setSearchValue] = useState('');

  // 保存模板弹窗
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveForm] = Form.useForm();
  const [saving, setSaving] = useState(false);

  // 编辑模板弹窗
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm] = Form.useForm();
  const [editingTemplate, setEditingTemplate] = useState<HomeTemplate | null>(null);

  // 预览弹窗
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewModules, setPreviewModules] = useState<DecorationModule[]>([]);
  const [previewTitle, setPreviewTitle] = useState('');

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTemplates({ page, pageSize, keyword });
      setTemplates(res.data?.list || []);
      setTotal(res.data?.total || 0);
    } catch {
      message.error('获取模板列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, keyword]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const handleSearch = () => {
    setKeyword(searchValue);
    setPage(1);
  };

  // 保存当前装修配置为模板
  const handleSaveAsTemplate = async () => {
    try {
      const values = await saveForm.validateFields();
      setSaving(true);

      // 获取当前首页配置
      const configRes = await getPageConfigs();
      const configs = configRes.data?.list || configRes.data || [];
      const list = Array.isArray(configs) ? configs : [];
      const published = list.find((c: any) => c.status === 'PUBLISHED');
      const current = published || list[0];

      if (!current) {
        message.warning('暂无首页装修配置，请先创建');
        return;
      }

      await createTemplate({
        name: values.name,
        description: values.description,
        modules: current.modules || [],
      });

      message.success('模板保存成功');
      setSaveModalOpen(false);
      saveForm.resetFields();
      fetchTemplates();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error(e.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  // 应用模板
  const handleApply = async (template: HomeTemplate) => {
    try {
      await applyTemplate(template.id);
      message.success(`模板"${template.name}"已应用到首页`);
      fetchTemplates();
    } catch {
      message.error('应用模板失败');
    }
  };

  // 复制模板
  const handleDuplicate = async (template: HomeTemplate) => {
    try {
      await duplicateTemplate(template.id);
      message.success('模板复制成功');
      fetchTemplates();
    } catch {
      message.error('复制失败');
    }
  };

  // 删除模板
  const handleDelete = async (template: HomeTemplate) => {
    try {
      await deleteTemplate(template.id);
      message.success('模板已删除');
      fetchTemplates();
    } catch {
      message.error('删除失败');
    }
  };

  // 预览模板
  const handlePreview = (template: HomeTemplate) => {
    setPreviewModules(template.modules as DecorationModule[]);
    setPreviewTitle(template.name);
    setPreviewOpen(true);
  };

  // 编辑模板信息
  const handleEdit = (template: HomeTemplate) => {
    setEditingTemplate(template);
    editForm.setFieldsValue({
      name: template.name,
      description: template.description || '',
    });
    setEditModalOpen(true);
  };

  const handleEditSubmit = async () => {
    try {
      const values = await editForm.validateFields();
      if (!editingTemplate) return;
      await updateTemplate(editingTemplate.id, values);
      message.success('更新成功');
      setEditModalOpen(false);
      fetchTemplates();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('更新失败');
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  return (
    <div className="template-page">
      {/* Header */}
      <div className="template-header">
        <div className="template-header-left">
          <h2 className="template-title">模板管理</h2>
          <p className="template-subtitle">选择并配置您的企业前端展示布局。</p>
        </div>
        <div className="template-header-right">
          <Input
            placeholder="搜索模板..."
            prefix={<SearchOutlined />}
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onPressEnter={handleSearch}
            style={{ width: 240 }}
            allowClear
          />
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setSaveModalOpen(true)}
          >
            保存当前为模板
          </Button>
        </div>
      </div>

      {/* Template Grid */}
      <Spin spinning={loading}>
        {templates.length === 0 && !loading ? (
          <Empty
            description="暂无模板"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            style={{ marginTop: 80 }}
          >
            <Button type="primary" onClick={() => setSaveModalOpen(true)}>
              保存当前装修为模板
            </Button>
          </Empty>
        ) : (
          <div className="template-grid">
            {templates.map((template) => (
              <div
                key={template.id}
                className={`template-card ${template.isActive ? 'template-card--active' : ''}`}
              >
                {template.isActive && (
                  <Tag className="template-card__badge" color="#111">当前使用</Tag>
                )}
                <div className="template-card__thumbnail" onClick={() => handlePreview(template)}>
                  {template.thumbnail ? (
                    <img src={template.thumbnail} alt={template.name} />
                  ) : (
                    <div className="template-card__placeholder">
                      <EyeOutlined style={{ fontSize: 32, color: '#ccc' }} />
                      <span>点击预览</span>
                    </div>
                  )}
                </div>
                <div className="template-card__body">
                  <div className="template-card__header">
                    <h3
                      className="template-card__name"
                      onClick={() => handleEdit(template)}
                      title="点击编辑"
                    >
                      {template.name}
                    </h3>
                    <div className="template-card__actions-hover">
                      <Button
                        type="text"
                        size="small"
                        icon={<CopyOutlined />}
                        onClick={() => handleDuplicate(template)}
                        title="复制"
                      />
                      <Popconfirm
                        title="确认删除此模板？"
                        onConfirm={() => handleDelete(template)}
                        okText="删除"
                        cancelText="取消"
                      >
                        <Button
                          type="text"
                          size="small"
                          icon={<DeleteOutlined />}
                          danger
                          title="删除"
                        />
                      </Popconfirm>
                    </div>
                  </div>
                  <p className="template-card__desc">
                    {template.description || '暂无描述'}
                  </p>
                  <div className="template-card__meta">
                    <span>{formatDate(template.updatedAt)}</span>
                  </div>
                  <div className="template-card__footer">
                    {template.isActive ? (
                      <Button block disabled>
                        已应用
                      </Button>
                    ) : (
                      <div className="template-card__footer-btns">
                        <Popconfirm
                          title="确认应用此模板？"
                          description="应用后当前首页配置将被替换为模板内容"
                          onConfirm={() => handleApply(template)}
                          okText="确认应用"
                          cancelText="取消"
                        >
                          <Button type="primary" className="template-card__apply-btn">
                            应用模板
                          </Button>
                        </Popconfirm>
                        <Popconfirm
                          title="确认删除此模板？"
                          onConfirm={() => handleDelete(template)}
                          okText="删除"
                          cancelText="取消"
                        >
                          <Button icon={<DeleteOutlined />} danger />
                        </Popconfirm>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Spin>

      {/* Pagination */}
      {total > pageSize && (
        <div className="template-pagination">
          <span className="template-pagination__total">共 {total} 个模板</span>
          <Pagination
            current={page}
            pageSize={pageSize}
            total={total}
            onChange={(p) => setPage(p)}
            showSizeChanger={false}
            size="small"
          />
        </div>
      )}

      {/* 保存模板弹窗 */}
      <Modal
        title="保存当前配置为模板"
        open={saveModalOpen}
        onOk={handleSaveAsTemplate}
        onCancel={() => { setSaveModalOpen(false); saveForm.resetFields(); }}
        confirmLoading={saving}
        okText="保存"
        cancelText="取消"
      >
        <Form form={saveForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="name"
            label="模板名称"
            rules={[{ required: true, message: '请输入模板名称' }]}
          >
            <Input placeholder="例如：极简专业版" maxLength={50} />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea placeholder="简要描述模板特点" rows={3} maxLength={200} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 编辑模板弹窗 */}
      <Modal
        title="编辑模板信息"
        open={editModalOpen}
        onOk={handleEditSubmit}
        onCancel={() => { setEditModalOpen(false); setEditingTemplate(null); }}
        okText="保存"
        cancelText="取消"
      >
        <Form form={editForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="name"
            label="模板名称"
            rules={[{ required: true, message: '请输入模板名称' }]}
          >
            <Input placeholder="模板名称" maxLength={50} />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea placeholder="简要描述模板特点" rows={3} maxLength={200} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 预览弹窗 */}
      <Modal
        title={`预览 - ${previewTitle}`}
        open={previewOpen}
        onCancel={() => setPreviewOpen(false)}
        footer={null}
        width={480}
        centered
      >
        <div style={{ height: 600, overflow: 'auto' }}>
          <PhonePreview modules={previewModules} selectedId={null} onSelect={() => {}} />
        </div>
      </Modal>
    </div>
  );
};

export default DecorationTemplates;
