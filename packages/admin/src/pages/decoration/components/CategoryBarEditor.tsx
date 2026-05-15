import React from 'react';
import { Input, Button } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import type { CategoryBarModule, CategoryBarItem } from '../types';
import LinkConfigPicker from './LinkConfigPicker';

interface Props {
  module: CategoryBarModule;
  onChange: (module: CategoryBarModule) => void;
}

const CategoryBarEditor: React.FC<Props> = ({ module, onChange }) => {
  const { config } = module;

  const updateItems = (items: CategoryBarItem[]) => {
    onChange({ ...module, config: { ...config, items } });
  };

  const updateItem = (id: string, patch: Partial<CategoryBarItem>) => {
    updateItems(config.items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const addItem = () => {
    const newItem: CategoryBarItem = {
      id: crypto.randomUUID(),
      icon: 'category',
      label: '新分类',
      link: { type: 'category', value: '' },
    };
    updateItems([...config.items, newItem]);
  };

  const removeItem = (id: string) => {
    updateItems(config.items.filter((item) => item.id !== id));
  };

  return (
    <div className="editor-section">
      <div style={{ marginBottom: 8, fontSize: 13, fontWeight: 500 }}>
        导航项 ({config.items.length})
      </div>
      <div style={{ fontSize: 12, color: '#999', marginBottom: 12 }}>
        图标名称使用 Material Symbols，如 computer、print、chair 等
      </div>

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
            <span style={{ fontSize: 12, fontWeight: 500, color: '#666' }}>#{idx + 1}</span>
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={() => removeItem(item.id)}
              disabled={config.items.length <= 1}
            />
          </div>

          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>图标名称</div>
            <Input
              size="small"
              placeholder="Material Symbols 图标名，如 computer"
              value={item.icon}
              onChange={(e) => updateItem(item.id, { icon: e.target.value })}
              addonBefore={
                <span className="material-symbols-outlined" style={{ fontSize: 16, lineHeight: '22px' }}>
                  {item.icon || 'category'}
                </span>
              }
            />
          </div>

          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>文字标签</div>
            <Input
              size="small"
              placeholder="分类名称"
              value={item.label}
              onChange={(e) => updateItem(item.id, { label: e.target.value })}
            />
          </div>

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
        添加导航项
      </Button>
    </div>
  );
};

export default CategoryBarEditor;
