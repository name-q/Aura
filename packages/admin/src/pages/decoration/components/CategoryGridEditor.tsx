import React from 'react';
import { Input, Button, Select } from 'antd';
import { PlusOutlined, DeleteOutlined, PictureOutlined } from '@ant-design/icons';
import type { CategoryGridModule, CategoryGridItem } from '../types';
import LinkConfigPicker from './LinkConfigPicker';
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

      {/* 布局说明 */}
      <div style={{ marginBottom: 12, padding: '8px 12px', background: '#f6f6f6', borderRadius: 6, fontSize: 12, color: '#666' }}>
        💡 推荐布局：1 个大卡片 (2×2) + 2 个小卡片 (1×1)，形成 Bento 网格效果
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
            background: item.size === 'large' ? '#f0f7ff' : '#fafafa',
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

          {/* 尺寸选择 */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>卡片尺寸</div>
            <Select
              size="small"
              value={item.size}
              onChange={(val) => updateItem(item.id, { size: val })}
              style={{ width: '100%' }}
              options={[
                { value: 'large', label: '大 (2×2) — 左侧主图' },
                { value: 'small', label: '小 (1×1) — 右侧副图' },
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
                    borderRadius: 8,
                  }}
                />
              </div>
            )}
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
