import React from 'react';
import { Input, InputNumber, Select } from 'antd';
import type { ProductGridModule } from '../types';
import LinkConfigPicker from './LinkConfigPicker';

interface Props {
  module: ProductGridModule;
  onChange: (module: ProductGridModule) => void;
}

const ProductGridEditor: React.FC<Props> = ({ module, onChange }) => {
  const { config } = module;

  const updateConfig = (patch: Partial<typeof config>) => {
    onChange({ ...module, config: { ...config, ...patch } });
  };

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

      {/* 数据来源 */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>数据来源</div>
        <Select
          size="small"
          value={config.source}
          onChange={(v) => updateConfig({ source: v })}
          style={{ width: '100%' }}
          options={[
            { value: 'hot', label: '热门推荐' },
            { value: 'new', label: '最新上架' },
            { value: 'category', label: '指定分类' },
            { value: 'manual', label: '手动选择' },
          ]}
        />
      </div>

      {/* 分类ID */}
      {config.source === 'category' && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>分类ID</div>
          <Input
            size="small"
            placeholder="输入分类ID"
            value={config.categoryId || ''}
            onChange={(e) => updateConfig({ categoryId: e.target.value })}
          />
        </div>
      )}

      {/* 数量 */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>展示数量</div>
        <InputNumber
          size="small"
          min={2}
          max={30}
          value={config.limit}
          onChange={(v) => updateConfig({ limit: v || 12 })}
          style={{ width: '100%' }}
        />
      </div>

      {/* 查看全部跳转 */}
      <div>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>"查看全部" 跳转</div>
        <LinkConfigPicker
          value={config.viewAllLink}
          onChange={(link) => updateConfig({ viewAllLink: link })}
        />
      </div>
    </div>
  );
};

export default ProductGridEditor;
