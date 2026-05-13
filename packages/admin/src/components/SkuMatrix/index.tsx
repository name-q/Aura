import React, { useState, useEffect, useCallback } from 'react';
import { Input, Button, Tag, Switch, Upload, InputNumber, Dropdown, message } from 'antd';
import { PlusOutlined, DeleteOutlined, SettingOutlined } from '@ant-design/icons';
import type { UploadProps } from 'antd/es/upload';
import './SkuMatrix.less';

export interface SpecDimension {
  name: string;
  values: string[];
}

export interface SkuRow {
  key: string;
  specs: Record<string, string>;
  price: number | null;
  stock: number;
  skuCode: string;
  image?: string;
  status: boolean;
}

export interface SkuMatrixProps {
  value?: { specs: SpecDimension[]; skus: SkuRow[] };
  onChange?: (data: { specs: SpecDimension[]; skus: SkuRow[] }) => void;
  onImageUpload?: UploadProps['customRequest'];
}

const SkuMatrix: React.FC<SkuMatrixProps> = ({ value, onChange, onImageUpload }) => {
  const [specs, setSpecs] = useState<SpecDimension[]>(value?.specs || []);
  const [skus, setSkus] = useState<SkuRow[]>(value?.skus || []);

  // Sync from external value
  useEffect(() => {
    if (value) {
      setSpecs(value.specs);
      setSkus(value.skus);
    }
  }, [value]);

  // Emit changes
  const emitChange = useCallback(
    (newSpecs: SpecDimension[], newSkus: SkuRow[]) => {
      onChange?.({ specs: newSpecs, skus: newSkus });
    },
    [onChange],
  );

  // Generate SKU combinations from specs (Cartesian product)
  const generateSkus = useCallback(
    (newSpecs: SpecDimension[]) => {
      if (newSpecs.length === 0 || newSpecs.every((s) => s.values.length === 0)) {
        const newSkus: SkuRow[] = [];
        setSkus(newSkus);
        emitChange(newSpecs, newSkus);
        return;
      }

      const combinations: Record<string, string>[] = newSpecs.reduce<Record<string, string>[]>(
        (acc, dim) => {
          if (dim.values.length === 0) return acc;
          if (acc.length === 0) {
            return dim.values.map((v) => ({ [dim.name]: v }));
          }
          const result: Record<string, string>[] = [];
          acc.forEach((existing) => {
            dim.values.forEach((v) => {
              result.push({ ...existing, [dim.name]: v });
            });
          });
          return result;
        },
        [],
      );

      setSkus((prev) => {
        const newSkus = combinations.map((combo) => {
          const comboKey = Object.values(combo).join('-');
          const existing = prev.find(
            (s) => Object.values(s.specs).join('-') === comboKey,
          );
          return existing || {
            key: comboKey + '-' + Date.now(),
            specs: combo,
            price: null,
            stock: 0,
            skuCode: '',
            status: true,
          };
        });
        emitChange(newSpecs, newSkus);
        return newSkus;
      });
    },
    [emitChange],
  );

  // Spec dimension operations
  const addSpecDimension = () => {
    const newSpecs = [...specs, { name: `规格名${specs.length + 1}`, values: [] }];
    setSpecs(newSpecs);
    emitChange(newSpecs, skus);
  };

  const updateSpecName = (index: number, name: string) => {
    const updated = [...specs];
    updated[index] = { ...updated[index], name };
    setSpecs(updated);
    // Regenerate SKUs with new spec names
    generateSkus(updated);
  };

  const addSpecValue = (dimIndex: number, value: string) => {
    if (!value.trim()) return;
    const updated = [...specs];
    if (!updated[dimIndex].values.includes(value.trim())) {
      updated[dimIndex] = {
        ...updated[dimIndex],
        values: [...updated[dimIndex].values, value.trim()],
      };
      setSpecs(updated);
      generateSkus(updated);
    }
  };

  const removeSpecValue = (dimIndex: number, valIndex: number) => {
    const updated = [...specs];
    updated[dimIndex] = {
      ...updated[dimIndex],
      values: updated[dimIndex].values.filter((_, i) => i !== valIndex),
    };
    setSpecs(updated);
    generateSkus(updated);
  };

  const removeSpecDimension = (index: number) => {
    const updated = specs.filter((_, i) => i !== index);
    setSpecs(updated);
    generateSkus(updated);
  };

  // SKU field update
  const updateSkuField = (key: string, field: keyof SkuRow, val: any) => {
    const newSkus = skus.map((s) => (s.key === key ? { ...s, [field]: val } : s));
    setSkus(newSkus);
    emitChange(specs, newSkus);
  };

  // Batch operations
  const batchSetPrice = () => {
    const priceStr = window.prompt('批量设置价格 (¥)');
    if (priceStr === null) return;
    const price = Number(priceStr);
    if (isNaN(price)) { message.error('请输入有效数字'); return; }
    const newSkus = skus.map((s) => ({ ...s, price }));
    setSkus(newSkus);
    emitChange(specs, newSkus);
  };

  const batchSetStock = () => {
    const stockStr = window.prompt('批量设置库存');
    if (stockStr === null) return;
    const stock = Number(stockStr);
    if (isNaN(stock)) { message.error('请输入有效数字'); return; }
    const newSkus = skus.map((s) => ({ ...s, stock }));
    setSkus(newSkus);
    emitChange(specs, newSkus);
  };

  const handleReset = () => {
    setSpecs([]);
    setSkus([]);
    emitChange([], []);
  };

  return (
    <div className="sku-matrix">
      {/* Spec Dimensions */}
      <div className="sku-matrix-specs">
        {specs.map((dim, dimIdx) => (
          <div key={dimIdx} className="spec-dimension-row">
            <Input
              className="spec-dim-name"
              value={dim.name}
              onChange={(e) => updateSpecName(dimIdx, e.target.value)}
              size="small"
            />
            <div className="spec-dim-values">
              {dim.values.map((val, valIdx) => (
                <Tag
                  key={val}
                  closable
                  onClose={() => removeSpecValue(dimIdx, valIdx)}
                  className="spec-value-tag"
                >
                  {val}
                </Tag>
              ))}
              <Input
                className="spec-add-value-input"
                placeholder="添加属性"
                size="small"
                onPressEnter={(e) => {
                  const target = e.target as HTMLInputElement;
                  addSpecValue(dimIdx, target.value);
                  target.value = '';
                }}
              />
            </div>
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={() => removeSpecDimension(dimIdx)}
            />
          </div>
        ))}
        <div className="spec-actions">
          <Button
            type="dashed"
            size="small"
            icon={<PlusOutlined />}
            onClick={addSpecDimension}
            className="add-dimension-btn"
          >
            添加新规格组
          </Button>
        </div>
      </div>

      {/* SKU Table */}
      {skus.length > 0 && (
        <div className="sku-matrix-table-wrapper">
          <table className="sku-matrix-table">
            <thead>
              <tr>
                <th className="col-img">图片</th>
                {specs.map((dim) => (
                  <th key={dim.name} className="col-spec">{dim.name}</th>
                ))}
                <th className="col-code">SKU编码</th>
                <th className="col-price">价格 (¥)</th>
                <th className="col-stock">库存</th>
                <th className="col-status">状态</th>
              </tr>
            </thead>
            <tbody>
              {skus.map((sku) => (
                <tr key={sku.key}>
                  <td className="col-img">
                    <Upload
                      accept="image/*"
                      showUploadList={false}
                      customRequest={onImageUpload}
                      onChange={({ file }) => {
                        if (file.status === 'done') {
                          updateSkuField(sku.key, 'image', (file.response as any)?.url);
                        }
                      }}
                    >
                      <div className="sku-thumb">
                        {sku.image ? (
                          <img src={sku.image} alt="" />
                        ) : (
                          <PlusOutlined />
                        )}
                      </div>
                    </Upload>
                  </td>
                  {specs.map((dim) => (
                    <td key={dim.name} className="col-spec">{sku.specs[dim.name]}</td>
                  ))}
                  <td className="col-code">
                    <Input
                      size="small"
                      value={sku.skuCode}
                      onChange={(e) => updateSkuField(sku.key, 'skuCode', e.target.value)}
                      placeholder="SKU编码"
                    />
                  </td>
                  <td className="col-price">
                    <InputNumber
                      size="small"
                      min={0}
                      precision={0}
                      value={sku.price}
                      onChange={(v) => updateSkuField(sku.key, 'price', v)}
                      placeholder="价格"
                      style={{ width: '100%' }}
                      controls={false}
                    />
                  </td>
                  <td className="col-stock">
                    <InputNumber
                      size="small"
                      min={0}
                      value={sku.stock}
                      onChange={(v) => updateSkuField(sku.key, 'stock', v || 0)}
                      style={{ width: '100%' }}
                      controls={false}
                    />
                  </td>
                  <td className="col-status">
                    <Switch
                      size="small"
                      checked={sku.status}
                      onChange={(v) => updateSkuField(sku.key, 'status', v)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Batch actions footer */}
          <div className="sku-matrix-footer">
            <label className="inherit-price-label">
              <input type="checkbox" defaultChecked />
              <span>启用 "继承 SPU 默认价格"</span>
            </label>
            <Dropdown
              menu={{
                items: [
                  { key: 'price', label: '批量设置价格', onClick: batchSetPrice },
                  { key: 'stock', label: '批量设置库存', onClick: batchSetStock },
                  { type: 'divider' },
                  { key: 'reset', label: '重置规则', danger: true, onClick: handleReset },
                ],
              }}
              trigger={['click']}
            >
              <Button type="text" size="small" icon={<SettingOutlined />}>
                批量操作
              </Button>
            </Dropdown>
          </div>
        </div>
      )}
    </div>
  );
};

export default SkuMatrix;
export { SkuMatrix };
