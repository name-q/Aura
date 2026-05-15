import React from 'react';
import { Input } from 'antd';
import { PictureOutlined } from '@ant-design/icons';
import { Button } from 'antd';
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

  // 确保始终有 3 个 item（1 large + 2 small）
  const items = config.items.length === 3
    ? config.items
    : [
        config.items[0] || { id: crypto.randomUUID(), title: '', subtitle: '', tag: '', image: '', size: 'large' as const, link: { type: 'none' as const, value: '' } },
        config.items[1] || { id: crypto.randomUUID(), title: '', subtitle: '', image: '', size: 'small' as const, link: { type: 'none' as const, value: '' } },
        config.items[2] || { id: crypto.randomUUID(), title: '', subtitle: '', image: '', size: 'small' as const, link: { type: 'none' as const, value: '' } },
      ];

  // 如果 items 数量不对，自动修正
  if (config.items.length !== 3) {
    setTimeout(() => updateConfig({ items }), 0);
  }

  const positionLabels = ['左侧主图 (大)', '右上 (小)', '右下 (小)'];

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

      {/* 固定 3 个网格项 */}
      {items.map((item, idx) => (
        <div
          key={item.id}
          style={{
            border: '1px solid #f0f0f0',
            borderRadius: 8,
            padding: 12,
            marginBottom: 12,
            background: idx === 0 ? '#f0f7ff' : '#fafafa',
          }}
        >
          <div style={{ marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#333' }}>
              {positionLabels[idx]}
            </span>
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
                  style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 8 }}
                />
              </div>
            )}
          </div>

          {/* 大卡片专属：标签 */}
          {idx === 0 && (
            <div style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>标签（左下角小标签）</div>
              <Input
                size="small"
                placeholder="如：核心设备"
                value={item.tag || ''}
                onChange={(e) => updateItem(item.id, { tag: e.target.value })}
              />
            </div>
          )}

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

      <ImagePicker {...pickerProps} />
    </div>
  );
};

export default CategoryGridEditor;
