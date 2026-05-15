import React from 'react';
import { Form, Input, Switch, InputNumber, Button, Upload, Space, Card } from 'antd';
import { PlusOutlined, DeleteOutlined, HolderOutlined } from '@ant-design/icons';
import type { BannerModule, BannerItem } from '../types';
import LinkConfigPicker from './LinkConfigPicker';

interface BannerEditorProps {
  module: BannerModule;
  onChange: (module: BannerModule) => void;
}

const BannerEditor: React.FC<BannerEditorProps> = ({ module, onChange }) => {
  const { config } = module;

  const updateConfig = (partial: Partial<BannerModule['config']>) => {
    onChange({ ...module, config: { ...config, ...partial } });
  };

  const updateItem = (index: number, partial: Partial<BannerItem>) => {
    const items = [...config.items];
    items[index] = { ...items[index], ...partial };
    updateConfig({ items });
  };

  const addItem = () => {
    const newItem: BannerItem = {
      id: crypto.randomUUID(),
      image: '',
      title: '',
      subtitle: '',
      link: { type: 'none', value: '' },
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
    <div className="banner-editor">
      <Form layout="vertical" size="small">
        <Form.Item label="模块标题">
          <Input
            value={module.title}
            onChange={(e) => onChange({ ...module, title: e.target.value })}
            placeholder="轮播图"
          />
        </Form.Item>

        <Form.Item label="自动播放">
          <Space>
            <Switch
              checked={config.autoPlay}
              onChange={(checked) => updateConfig({ autoPlay: checked })}
            />
            {config.autoPlay && (
              <InputNumber
                min={2}
                max={10}
                value={config.interval}
                onChange={(val) => updateConfig({ interval: val || 5 })}
                addonAfter="秒"
                style={{ width: 120 }}
              />
            )}
          </Space>
        </Form.Item>

        <Form.Item label="轮播图片">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {config.items.map((item, index) => (
              <Card
                key={item.id}
                size="small"
                title={
                  <Space>
                    <HolderOutlined style={{ cursor: 'grab', color: '#999' }} />
                    <span>图片 {index + 1}</span>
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
                  {item.image ? (
                    <div style={{ position: 'relative' }}>
                      <img
                        src={item.image}
                        alt=""
                        style={{ width: '100%', height: 80, objectFit: 'cover', borderRadius: 4 }}
                      />
                      <Upload
                        showUploadList={false}
                        beforeUpload={(file) => handleUpload(index, file)}
                        accept="image/*"
                      >
                        <Button size="small" style={{ position: 'absolute', top: 4, right: 4 }}>
                          替换
                        </Button>
                      </Upload>
                    </div>
                  ) : (
                    <Upload
                      showUploadList={false}
                      beforeUpload={(file) => handleUpload(index, file)}
                      accept="image/*"
                    >
                      <div
                        style={{
                          width: '100%',
                          height: 80,
                          border: '1px dashed #d9d9d9',
                          borderRadius: 4,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          background: '#fafafa',
                        }}
                      >
                        <PlusOutlined /> 上传图片
                      </div>
                    </Upload>
                  )}
                  <Input
                    placeholder="标题（可选）"
                    value={item.title}
                    onChange={(e) => updateItem(index, { title: e.target.value })}
                  />
                  <LinkConfigPicker
                    value={item.link}
                    onChange={(link) => updateItem(index, { link })}
                  />
                </Space>
              </Card>
            ))}
            <Button type="dashed" onClick={addItem} icon={<PlusOutlined />} block>
              添加轮播图
            </Button>
          </div>
        </Form.Item>
      </Form>
    </div>
  );
};

export default BannerEditor;
