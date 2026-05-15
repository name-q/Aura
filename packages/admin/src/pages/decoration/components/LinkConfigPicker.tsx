import React from 'react';
import { Select, Input, Space } from 'antd';
import type { LinkConfig } from '../types';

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

  const handleTypeChange = (type: LinkConfig['type']) => {
    onChange?.({ type, value: '' });
  };

  const handleValueChange = (val: string) => {
    onChange?.({ ...linkConfig, value: val });
  };

  const renderValueInput = () => {
    switch (linkConfig.type) {
      case 'product':
        return (
          <Input
            placeholder="输入商品ID"
            value={linkConfig.value}
            onChange={(e) => handleValueChange(e.target.value)}
          />
        );
      case 'category':
        return (
          <Input
            placeholder="输入分类ID"
            value={linkConfig.value}
            onChange={(e) => handleValueChange(e.target.value)}
          />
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
