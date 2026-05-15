import React from 'react';
import { Input, Button, Select } from 'antd';
import { PlusOutlined, DeleteOutlined, PictureOutlined } from '@ant-design/icons';
import type { CategoryGridModule, CategoryGridItem } from '../types';
import LinkConfigPicker from './LinkConfigPicker';
import ImageRadiusPicker from './ImageRadiusPicker';
import ImagePicker, { useImagePicker } from '@/components/ImagePicker';

interface Props {
  module: CategoryGridModule;
  onChange: (module: CategoryGridModule) => void;
}

const CategoryGridEditor: React.FC<Props> = ({ module, onChange }) => {
  const { config } = module;
  const { open, pickerProps } = useImagePicker();

  const updateConfig = (patch: Partial<typeof config>) => {
    onChange({ ...module, config: { ...config, ...patch } });
  };

  const updateItem = (id: string, patch: Partial<CategoryGridItem>) => {
    const items = config.items.map((i) => (i.id === id ? { ...i, ...patch } : i));
    updateConfig({ items });
  };

  const addItem = () => {
    const newItem: CategoryGridItem = {
      id: crypto.randomUUID(),
      title: '',
      subtitle: '',
      image: '',
      price: '',
      size: 'small',
      link: { type: 'none', value: '' },
      imageRadius: 'medium',
    };
    updateConfig({ items: [...config.items, newItem] });
  };

  const removeItem = (id: string) => {
    updateConfig({ items: config.items.filter((i) => i.id !== id) });
  };

  const sizeLabel = { large: '大 (2x2)', medium: '中 (1x1)', small: '小 (1x1)' };

  return (
    <div className="editor-section">
      {/* 标题 */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>区块标题</div>
        <Input
          size="small"
          value={config.sectionTitle}
          onChange={(e) => updateConfig({ sectionTitle: e.target.value })}
        />
      </div>

      {/* 网格项 */}
      <div style={{ marginBottom: 8, fontSize: 13, fontWeight: 500 }}>网格项 ({config.items.length})</div>
      {config.items.map((item, idx) => (
        <div
          key={item.id}
          style={{
            border: '1px solid #f0f0f0',
            borderRadius: 8,
            padding: 12,
            marginBottom: 12,
            background: '#fafafa',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: '#666' }}>
              #{idx + 1} · {sizeLabel[item.size]}
            </span>
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={() => removeItem(item.id)}
            />
          </div>

          {/* 尺寸 */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>尺寸</div>
            <Select
              size="small"
              value={item.size}
              onChange={(v) => updateItem(item.id, { size: v })}
              style={{ width: '100%' }}
              options={[
                { value: 'large', label: '大 (占2列2行)' },
                { value: 'medium', label: '中 (占1列1行)' },
                { value: 'small', label: '小 (占1列1行)' },
              ]}
            />
          </div>

          {/* 图片 */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>图片</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <Input
                size="small"
                placeholder="图片URL"
                value={item.image}
                onChange={(e) => updateItem(item.id, { image: e.target.value })}
                style={{ flex: 1 }}
              />
              <Button
                size="small"
                icon={<PictureOutlined />}
                onClick={() => open((url) => updateItem(item.id, { image: url }))}
              />
            </div>
            {item.image && (
              <div style={{ marginTop: 6 }}>
                <img
                  src={item.image}
                  alt="预览"
                  style={{
                    width: 60,
                    height: 60,
                    objectFit: 'cover',
                    borderRadius: item.imageRadius === 'full' ? '50%' : item.imageRadius === 'large' ? 16 : item.imageRadius === 'small' ? 4 : item.imageRadius === 'medium' ? 8 : 0,
                  }}
                />
              </div>
            )}
          </div>

          {/* 图片圆角 */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>图片圆角</div>
            <ImageRadiusPicker
              value={item.imageRadius || 'medium'}
              onChange={(v) => updateItem(item.id, { imageRadius: v })}
            />
          </div>

          {/* 标题 */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>标题</div>
            <Input
              size="small"
              value={item.title}
              onChange={(e) => updateItem(item.id, { title: e.target.value })}
            />
          </div>

          {/* 描述 */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>描述</div>
            <Input
              size="small"
              value={item.subtitle}
              onChange={(e) => updateItem(item.id, { subtitle: e.target.value })}
            />
          </div>

          {/* 价格 */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>价格标签</div>
            <Input
              size="small"
              placeholder="如 ¥399"
              value={item.price}
              onChange={(e) => updateItem(item.id, { price: e.target.value })}
            />
          </div>

          {/* 跳转 */}
          <div>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>跳转链接</div>
            <LinkConfigPicker
              value={item.link}
              onChange={(link) => updateItem(item.id, { link })}
            />
          </div>
        </div>
      ))}

      <Button type="dashed" icon={<PlusOutlined />} block onClick={addItem}>
        添加网格项
      </Button>

      <ImagePicker {...pickerProps} />
    </div>
  );
};

export default CategoryGridEditor;
