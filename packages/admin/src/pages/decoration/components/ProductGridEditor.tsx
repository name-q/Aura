import React, { useState } from 'react';
import { Input, InputNumber, Select, Button, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import type { ProductGridModule } from '../types';
import LinkConfigPicker from './LinkConfigPicker';
import CategoryPicker from './CategoryPicker';
import ProductPicker from './ProductPicker';

interface Props {
  module: ProductGridModule;
  onChange: (module: ProductGridModule) => void;
}

const ProductGridEditor: React.FC<Props> = ({ module, onChange }) => {
  const { config } = module;
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [productPickerOpen, setProductPickerOpen] = useState(false);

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

      {/* 分类选择 */}
      {config.source === 'category' && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>选择分类</div>
          {config.categoryId ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Tag color="green">{config.categoryId}</Tag>
              <Button type="link" size="small" onClick={() => setCategoryPickerOpen(true)}>
                更换
              </Button>
              <Button type="link" size="small" danger onClick={() => updateConfig({ categoryId: '' })}>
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
            onConfirm={(category) => updateConfig({ categoryId: category.id })}
          />
        </div>
      )}

      {/* 手动选择商品 */}
      {config.source === 'manual' && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>已选商品 ({config.productIds?.length || 0})</div>
          {config.productIds && config.productIds.length > 0 && (
            <div style={{ marginBottom: 8, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {config.productIds.map((id) => (
                <Tag
                  key={id}
                  closable
                  onClose={() => {
                    updateConfig({ productIds: config.productIds?.filter((pid) => pid !== id) });
                  }}
                >
                  {id.slice(0, 8)}...
                </Tag>
              ))}
            </div>
          )}
          <Button
            size="small"
            icon={<SearchOutlined />}
            onClick={() => setProductPickerOpen(true)}
            block
          >
            选择商品
          </Button>
          <ProductPicker
            open={productPickerOpen}
            onClose={() => setProductPickerOpen(false)}
            onConfirm={(products) => {
              updateConfig({ productIds: products.map((p) => p.id) });
            }}
            multiple
            selectedIds={config.productIds || []}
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
