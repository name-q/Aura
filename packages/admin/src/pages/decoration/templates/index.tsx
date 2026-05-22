import React, { useState, useEffect, useCallback } from 'react';
import { Input, Button, Modal, Form, message, Popconfirm, Empty, Spin } from 'antd';
import {
  SearchOutlined,
  ArrowLeftOutlined,
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import {
  getTemplates,
  updateTemplate,
  deleteTemplate,
  applyTemplate,
  type HomeTemplate,
} from '@/services/template';
import PhonePreview from '../components/PhonePreview';
import type { DecorationModule } from '../types';
import './index.less';

const DecorationTemplates: React.FC = () => {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<HomeTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [searchValue, setSearchValue] = useState('');

  // 编辑模板名称弹窗
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm] = Form.useForm();
  const [editingTemplate, setEditingTemplate] = useState<HomeTemplate | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  // 预览弹窗
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewModules, setPreviewModules] = useState<DecorationModule[]>([]);
  const [previewTitle, setPreviewTitle] = useState('');

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTemplates({ keyword });
      setTemplates(res.data?.list || []);
    } catch {
      message.error('获取模板列表失败');
    } finally {
      setLoading(false);
    }
  }, [keyword]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const handleSearch = () => {
    setKeyword(searchValue);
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

  // 编辑模板名称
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
      setEditSaving(true);
      await updateTemplate(editingTemplate.id, values);
      message.success('更新成功');
      setEditModalOpen(false);
      fetchTemplates();
    } catch (e: any) {
      if (e.errorFields) return;
      message.error('更新失败');
    } finally {
      setEditSaving(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="template-page">
      {/* Page Header */}
      <div className="template-header">
        <div className="template-header-left">
          <h2 className="template-title">已保存模板</h2>
          <p className="template-subtitle">管理并应用您自定义保存的页面布局与配置。</p>
        </div>
        <div className="template-header-right">
          <Input
            placeholder="搜索模板名称..."
            prefix={<SearchOutlined />}
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onPressEnter={handleSearch}
            className="template-search-input"
            allowClear
          />
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/decoration/home')}
          >
            返回装修
          </Button>
        </div>
      </div>

      {/* Template Grid */}
      <Spin spinning={loading}>
        {templates.length === 0 && !loading ? (
          <Empty
            description="暂无已保存的模板"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            className="template-empty"
          />
        ) : (
          <div className="template-grid">
            {templates.map((template) => (
              <div key={template.id} className="template-card">
                {/* Thumbnail */}
                <div className="template-card-preview" onClick={() => handlePreview(template)}>
                  {template.thumbnail ? (
                    <img src={template.thumbnail} alt={template.name} />
                  ) : (
                    <div className="template-card-placeholder">
                      <EyeOutlined style={{ fontSize: 36, color: '#ccc' }} />
                    </div>
                  )}
                  {template.isActive && (
                    <span className="template-card-badge">使用中</span>
                  )}
                  <div className="template-card-preview-overlay" />
                </div>

                {/* Body */}
                <div className="template-card-body">
                  <div className="template-card-title-row">
                    <h3 className="template-card-name">{template.name}</h3>
                  </div>
                  <div className="template-card-dates">
                    <div className="template-card-date">
                      <span className="template-card-date-label">创建:</span>
                      <span>{formatDate(template.createdAt)}</span>
                    </div>
                    <div className="template-card-date">
                      <span className="template-card-date-label">编辑:</span>
                      <span>{formatDate(template.updatedAt)}</span>
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="template-card-footer">
                  <div className="template-card-actions">
                    <Button
                      type="text"
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => handlePreview(template)}
                      title="预览"
                    />
                    <Button
                      type="text"
                      size="small"
                      icon={<EditOutlined />}
                      onClick={() => handleEdit(template)}
                      title="编辑名称"
                    />
                    {template.isActive ? (
                      <Button
                        type="text"
                        size="small"
                        icon={<DeleteOutlined />}
                        disabled
                        title="使用中的模板不可删除"
                      />
                    ) : (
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
                    )}
                  </div>
                  <Popconfirm
                    title="确认应用此模板？"
                    description="应用后当前首页配置将被替换为模板内容"
                    onConfirm={() => handleApply(template)}
                    okText="确认应用"
                    cancelText="取消"
                  >
                    <Button type="primary" size="small" className="template-apply-btn">
                      应用模板
                    </Button>
                  </Popconfirm>
                </div>
              </div>
            ))}
          </div>
        )}
      </Spin>

      {/* 编辑模板名称弹窗 */}
      <Modal
        title="编辑模板"
        open={editModalOpen}
        onCancel={() => setEditModalOpen(false)}
        onOk={handleEditSubmit}
        confirmLoading={editSaving}
        okText="保存"
        cancelText="取消"
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="name"
            label="模板名称"
            rules={[{ required: true, message: '请输入模板名称' }]}
          >
            <Input placeholder="请输入模板名称" />
          </Form.Item>
          <Form.Item name="description" label="模板描述">
            <Input.TextArea placeholder="简要描述该模板的适用场景或特色..." rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 预览弹窗 */}
      <Modal
        title={`预览 - ${previewTitle}`}
        open={previewOpen}
        onCancel={() => setPreviewOpen(false)}
        footer={null}
        width={420}
        centered
        destroyOnClose
      >
        <div style={{ height: 600, overflow: 'hidden' }}>
          <PhonePreview modules={previewModules} selectedId={null} onSelect={() => {}} />
        </div>
      </Modal>
    </div>
  );
};

export default DecorationTemplates;
