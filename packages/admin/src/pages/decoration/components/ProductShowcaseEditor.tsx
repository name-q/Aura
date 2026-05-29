import React, { useState, useEffect } from 'react';
import { Input, Select, InputNumber, Button, Tag, Avatar } from 'antd';
import { SearchOutlined, DeleteOutlined } from '@ant-design/icons';
import type { ProductShowcaseModule } from '../types';
import LinkConfigPicker from './LinkConfigPicker';
import CategoryPicker from './CategoryPicker';
import ProductPicker from './ProductPicker';

interface SelectedProduct {
  id: string;
  name: string;
  image?: string;
  price?: number;
}

interface Props {
  module: ProductShowcaseModule;
  onChange: (module: ProductShowcaseModule) => void;
}

const ProductShowcaseEditor: React.FC<Props> = ({ module, onChange }) => {
  const { config } = module;
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>(
    () => config._selectedProducts || []
  );

  // 当 config._selectedProducts 变化时同步（切换组件回来时恢复）
  useEffect(() => {
    if (config._selectedProducts && config._selectedProducts.length > 0 && selectedProducts.length === 0) {
      setSelectedProducts(config._selectedProducts);
    }
  }, [config._selectedProducts]);

  const updateConfig = (patch: Partial<typeof config>) => {
    onChange({ ...module, config: { ...config, ...patch } });
  };

  const handleProductConfirm = (products: SelectedProduct[]) => {
    setSelectedProducts(products);
    updateConfig({
      productIds: products.map((p) => p.id),
      _selectedProducts: products,
    });
  };

  const removeProduct = (id: string) => {
    const updated = selectedProducts.filter((p) => p.id !== id);
    setSelectedProducts(updated);
    updateConfig({
      productIds: updated.map((p) => p.id),
      _selectedProducts: updated,
    });
  };

  const formatPrice = (price?: number) => {
    if (!price) return '';
    return `¥${(price / 100).toFixed(2)}`;
  };

  return (
    <div className="editor-section">
      {/* 标题 */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>区块标题</div>
        <Input
          size="small"
          placeholder="如：精选单品"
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
            { value: 'hot', label: '热门商品' },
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
          <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>
            已选商品 ({selectedProducts.length || config.productIds?.length || 0})
          </div>
          {selectedProducts.length > 0 ? (
            <div style={{ marginBottom: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {selectedProducts.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 8px',
                    background: '#fafafa',
                    borderRadius: 6,
                    border: '1px solid #f0f0f0',
                  }}
                >
                  <Avatar
                    shape="square"
                    size={32}
                    src={p.image}
                    style={{ flexShrink: 0, background: '#f0f0f0' }}
                  >
                    {p.name?.[0]}
                  </Avatar>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.name}
                    </div>
                    {p.price && (
                      <div style={{ fontSize: 11, color: '#999' }}>{formatPrice(p.price)}</div>
                    )}
                  </div>
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => removeProduct(p.id)}
                  />
                </div>
              ))}
            </div>
          ) : config.productIds && config.productIds.length > 0 ? (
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
          ) : null}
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
            onConfirm={handleProductConfirm}
            multiple
            selectedIds={config.productIds || []}
          />
        </div>
      )}

      {/* 数量（非手动模式） */}
      {config.source !== 'manual' && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>展示数量</div>
          <InputNumber
            size="small"
            min={1}
            max={20}
            value={config.limit}
            onChange={(v) => updateConfig({ limit: v || 8 })}
            style={{ width: '100%' }}
          />
        </div>
      )}

      {/* 查看全部链接 */}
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

export default ProductShowcaseEditor;
