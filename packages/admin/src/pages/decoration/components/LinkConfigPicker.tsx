import React, { useState } from 'react';
import { Select, Input, Space, Button, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import type { LinkConfig } from '../types';
import ProductPicker from './ProductPicker';
import CategoryPicker from './CategoryPicker';

const LINK_TYPE_OPTIONS = [
  { value: 'none', label: '无跳转' },
  { value: 'product', label: '指定商品' },
  { value: 'category', label: '指定分类' },
  { value: 'search', label: '搜索结果' },
  { value: 'hot', label: '热门推荐' },
  { value: 'new', label: '新品上架' },
  { value: 'url', label: '自定义URL' },
];

interface LinkConfigPickerProps {
  value?: LinkConfig;
  onChange?: (value: LinkConfig) => void;
}

const LinkConfigPicker: React.FC<LinkConfigPickerProps> = ({ value, onChange }) => {
  const linkConfig = value || { type: 'none' as const, value: '' };
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);

  const handleTypeChange = (type: LinkConfig['type']) => {
    onChange?.({ type, value: '', label: '' });
  };

  const handleValueChange = (val: string) => {
    onChange?.({ ...linkConfig, value: val });
  };

  const renderValueInput = () => {
    switch (linkConfig.type) {
      case 'product':
        return (
          <div>
            {linkConfig.value ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Tag color="blue">{linkConfig.label || linkConfig.value}</Tag>
                <Button type="link" size="small" onClick={() => setProductPickerOpen(true)}>
                  更换
                </Button>
                <Button type="link" size="small" danger onClick={() => onChange?.({ ...linkConfig, value: '', label: '' })}>
                  清除
                </Button>
              </div>
            ) : (
              <Button
                size="small"
                icon={<SearchOutlined />}
                onClick={() => setProductPickerOpen(true)}
                block
              >
                选择商品
              </Button>
            )}
            <ProductPicker
              open={productPickerOpen}
              onClose={() => setProductPickerOpen(false)}
              onConfirm={(products) => {
                if (products.length > 0) {
                  onChange?.({ ...linkConfig, value: products[0].id, label: products[0].name });
                }
              }}
              selectedIds={linkConfig.value ? [linkConfig.value] : []}
            />
          </div>
        );
      case 'category':
        return (
          <div>
            {linkConfig.value ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Tag color="green">{linkConfig.label || linkConfig.value}</Tag>
                <Button type="link" size="small" onClick={() => setCategoryPickerOpen(true)}>
                  更换
                </Button>
                <Button type="link" size="small" danger onClick={() => onChange?.({ ...linkConfig, value: '', label: '' })}>
                  清除
                </Button>
              </div>
            ) : (
              <Button
                size="small"
                icon={<SearchOutlined />}
                onClick={() => setCategoryPickerOpen(true)}
                block
              >
                选择分类
              </Button>
            )}
            <CategoryPicker
              open={categoryPickerOpen}
              onClose={() => setCategoryPickerOpen(false)}
              onConfirm={(category) => {
                onChange?.({ ...linkConfig, value: category.id, label: category.name });
              }}
            />
          </div>
        );
      case 'search':
        return (
          <Input
            placeholder="输入搜索关键词"
            value={linkConfig.value}
            onChange={(e) => handleValueChange(e.target.value)}
          />
        );
      case 'url':
        return (
          <Input
            placeholder="输入跳转URL"
            value={linkConfig.value}
            onChange={(e) => handleValueChange(e.target.value)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={8}>
      <Select
        value={linkConfig.type}
        onChange={handleTypeChange}
        options={LINK_TYPE_OPTIONS}
        style={{ width: '100%' }}
        placeholder="选择跳转类型"
      />
      {renderValueInput()}
    </Space>
  );
};

export default LinkConfigPicker;
