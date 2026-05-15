import React from 'react';
import { Form, Input, InputNumber, Radio, Button, Upload, Space, Card } from 'antd';
import { PlusOutlined, DeleteOutlined, HolderOutlined } from '@ant-design/icons';
import type { CategoryNavModule, CategoryNavItem } from '../types';
import LinkConfigPicker from './LinkConfigPicker';

interface CategoryNavEditorProps {
  module: CategoryNavModule;
  onChange: (module: CategoryNavModule) => void;
}

const CategoryNavEditor: React.FC<CategoryNavEditorProps> = ({ module, onChange }) => {
  const { config } = module;

  const updateConfig = (partial: Partial<CategoryNavModule['config']>) => {
    onChange({ ...module, config: { ...config, ...partial } });
  };

  const updateItem = (index: number, partial: Partial<CategoryNavItem>) => {
    const items = [...config.items];
    items[index] = { ...items[index], ...partial };
    updateConfig({ items });
  };

  const addItem = () => {
    const newItem: CategoryNavItem = {
      id: crypto.randomUUID(),
      name: '',
      icon: '',
      image: '',
      link: { type: 'category', value: '' },
      sort: config.items.length,
    };
    updateConfig({ items: [...config.items, newItem] });
  };

  const removeItem = (index: number) => {
    const items = config.items.filter((_, i) => i !== index);
    updateConfig({ items });
  };

  const handleUpload = (index: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    fetch('/api/upload/image', {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('aura_token')}` },
      body: formData,
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.code === 0 && data.data?.url) {
          updateItem(index, { image: data.data.url });
        }
      });
    return false;
  };

  return (
    <div className="category-nav-editor">
      <Form layout="vertical" size="small">
        <Form.Item label="模块标题">
          <Input
            value={module.title}
            onChange={(e) => onChange({ ...module, title: e.target.value })}
            placeholder="金刚区"
          />
        </Form.Item>

        <Form.Item label="展示样式">
          <Radio.Group
            value={config.style}
            onChange={(e) => updateConfig({ style: e.target.value })}
          >
            <Radio.Button value="icon">图标模式</Radio.Button>
            <Radio.Button value="image">图片模式</Radio.Button>
          </Radio.Group>
        </Form.Item>

        <Form.Item label="每行列数">
          <InputNumber
            min={3}
            max={5}
            value={config.columns}
            onChange={(val) => updateConfig({ columns: val || 4 })}
          />
        </Form.Item>

        <Form.Item label="导航项">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {config.items.map((item, index) => (
              <Card
                key={item.id}
                size="small"
                title={
                  <Space>
                    <HolderOutlined style={{ cursor: 'grab', color: '#999' }} />
                    <span>{item.name || `项目 ${index + 1}`}</span>
                  </Space>
                }
                extra={
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => removeItem(index)}
                    size="small"
                  />
                }
              >
                <Space direction="vertical" style={{ width: '100%' }} size={8}>
                  <Input
                    placeholder="名称"
                    value={item.name}
                    onChange={(e) => updateItem(index, { name: e.target.value })}
                  />
                  {config.style === 'icon' ? (
                    <Input
                      placeholder="图标名称（如 package, monitor 等）"
                      value={item.icon}
                      onChange={(e) => updateItem(index, { icon: e.target.value })}
                    />
                  ) : (
                    <>
                      {item.image ? (
                        <div style={{ position: 'relative' }}>
                          <img
                            src={item.image}
                            alt=""
                            style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4 }}
                          />
                          <Upload
                            showUploadList={false}
                            beforeUpload={(file) => handleUpload(index, file)}
                            accept="image/*"
                          >
                            <Button size="small">替换</Button>
                          </Upload>
                        </div>
                      ) : (
                        <Upload
                          showUploadList={false}
                          beforeUpload={(file) => handleUpload(index, file)}
                          accept="image/*"
                        >
                          <Button icon={<PlusOutlined />} size="small">
                            上传图片
                          </Button>
                        </Upload>
                      )}
                    </>
                  )}
                  <LinkConfigPicker
                    value={item.link}
                    onChange={(link) => updateItem(index, { link })}
                  />
                </Space>
              </Card>
            ))}
            <Button type="dashed" onClick={addItem} icon={<PlusOutlined />} block>
              添加导航项
            </Button>
          </div>
        </Form.Item>
      </Form>
    </div>
  );
};

export default CategoryNavEditor;
