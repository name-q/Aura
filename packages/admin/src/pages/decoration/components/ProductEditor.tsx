import React from 'react';
import { Form, Input, InputNumber, Radio, Switch, Select, Space } from 'antd';
import type { ProductModule } from '../types';
import LinkConfigPicker from './LinkConfigPicker';

interface ProductEditorProps {
  module: ProductModule;
  onChange: (module: ProductModule) => void;
}

const ProductEditor: React.FC<ProductEditorProps> = ({ module, onChange }) => {
  const { config } = module;

  const updateConfig = (partial: Partial<ProductModule['config']>) => {
    onChange({ ...module, config: { ...config, ...partial } });
  };

  return (
    <div className="product-editor">
      <Form layout="vertical" size="small">
        <Form.Item label="模块标题">
          <Input
            value={module.title}
            onChange={(e) => onChange({ ...module, title: e.target.value })}
            placeholder="商品推荐"
          />
        </Form.Item>

        <Form.Item label="数据来源">
          <Select
            value={config.source}
            onChange={(val) => updateConfig({ source: val })}
            options={[
              { value: 'hot', label: '热门商品' },
              { value: 'new', label: '新品上架' },
              { value: 'category', label: '指定分类' },
              { value: 'manual', label: '手动选择' },
            ]}
          />
        </Form.Item>

        {config.source === 'category' && (
          <Form.Item label="分类ID">
            <Input
              value={config.categoryId}
              onChange={(e) => updateConfig({ categoryId: e.target.value })}
              placeholder="输入分类ID"
            />
          </Form.Item>
        )}

        <Form.Item label="展示数量">
          <InputNumber
            min={2}
            max={20}
            value={config.limit}
            onChange={(val) => updateConfig({ limit: val || 6 })}
          />
        </Form.Item>

        <Form.Item label="列数">
          <Radio.Group
            value={config.columns}
            onChange={(e) => updateConfig({ columns: e.target.value })}
          >
            <Radio.Button value={2}>2列</Radio.Button>
            <Radio.Button value={3}>3列</Radio.Button>
          </Radio.Group>
        </Form.Item>

        <Form.Item label="显示选项">
          <Space direction="vertical">
            <Space>
              <Switch
                checked={config.showPrice}
                onChange={(checked) => updateConfig({ showPrice: checked })}
                size="small"
              />
              <span>显示价格</span>
            </Space>
            <Space>
              <Switch
                checked={config.showSales}
                onChange={(checked) => updateConfig({ showSales: checked })}
                size="small"
              />
              <span>显示销量</span>
            </Space>
          </Space>
        </Form.Item>

        <Form.Item label="「查看全部」跳转">
          <LinkConfigPicker
            value={config.viewAllLink}
            onChange={(link) => updateConfig({ viewAllLink: link })}
          />
        </Form.Item>
      </Form>
    </div>
  );
};

export default ProductEditor;
