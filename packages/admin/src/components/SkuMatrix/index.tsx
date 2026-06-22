import React, { useState, useEffect, useCallback } from 'react';
import { Input, Switch, Upload, InputNumber, Dropdown, message, Modal } from 'antd';
import { Plus, X, Trash2, RotateCcw, ChevronDown, ChevronRight, ImagePlus, RefreshCw } from 'lucide-react';
import type { UploadProps } from 'antd/es/upload';
import { deleteImage } from '@/services/product';
import type { MenuProps } from 'antd';
import './SkuMatrix.less';

export interface SpecDimension {
  name: string;
  values: string[];
}

export interface TechParam {
  key: string;
  value: string;
}

export interface SkuRow {
  key: string;
  specs: Record<string, string>;
  price: number | null;
  stock: number;
  skuCode: string;
  image?: string;
  images?: string[];
  taxRate?: number | null;
  status: boolean;
  techParams?: TechParam[];
  unit?: string | null;
  minOrder?: number | null;
}

export interface SkuMatrixProps {
  value?: { specs: SpecDimension[]; skus: SkuRow[] };
  onChange?: (data: { specs: SpecDimension[]; skus: SkuRow[] }) => void;
  onImageUpload?: UploadProps['customRequest'];
  /** SPU-level default price (shown in single-product mode or inherited) */
  spuPrice?: number | null;
  /** SPU-level default stock */
  spuStock?: number;
  /** Callback for SPU-level field changes (single-product mode) */
  onSpuFieldChange?: (field: 'price' | 'stock' | 'taxRate', value: number | null) => void;
  /** SPU-level tax rate */
  spuTaxRate?: number | null;
  /** SPU-level status */
  spuStatus?: boolean;
  /** SPU-level tech params (single-product mode) */
  spuTechParams?: TechParam[];
  /** Callback for SPU-level tech params changes */
  onSpuTechParamsChange?: (params: TechParam[]) => void;
}

const SkuMatrix: React.FC<SkuMatrixProps> = ({
  value,
  onChange,
  onImageUpload,
  spuPrice,
  spuStock,
  spuTaxRate,
  spuStatus,
  onSpuFieldChange,
  spuTechParams,
  onSpuTechParamsChange,
}) => {
  const [specs, setSpecs] = useState<SpecDimension[]>(value?.specs || []);
  const [skus, setSkus] = useState<SkuRow[]>(value?.skus || []);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState('');

  useEffect(() => {
    if (value) {
      setSpecs(value.specs);
      setSkus(value.skus);
    }
  }, [value]);

  const emitChange = useCallback(
    (newSpecs: SpecDimension[], newSkus: SkuRow[]) => {
      onChange?.({ specs: newSpecs, skus: newSkus });
    },
    [onChange],
  );

  // Generate SKU combinations (Cartesian product)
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
            key: comboKey + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
            specs: combo,
            price: null,
            stock: 0,
            skuCode: '',
            taxRate: null,
            status: true,
            techParams: [],
            unit: null,
            minOrder: null,
          };
        });
        emitChange(newSpecs, newSkus);
        return newSkus;
      });
    },
    [emitChange],
  );

  // Spec operations
  const addSpecDimension = () => {
    const newSpecs = [...specs, { name: `规格名${specs.length + 1}`, values: [] }];
    setSpecs(newSpecs);
    emitChange(newSpecs, skus);
  };

  const updateSpecName = (index: number, name: string) => {
    const updated = [...specs];
    updated[index] = { ...updated[index], name };
    setSpecs(updated);
    generateSkus(updated);
  };

  const addSpecValue = (dimIndex: number, val: string) => {
    if (!val.trim()) return;
    const updated = [...specs];
    if (!updated[dimIndex].values.includes(val.trim())) {
      updated[dimIndex] = {
        ...updated[dimIndex],
        values: [...updated[dimIndex].values, val.trim()],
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
  const updateSkuField = (key: string, field: keyof SkuRow, val: unknown) => {
    const newSkus = skus.map((s) => (s.key === key ? { ...s, [field]: val } : s));
    setSkus(newSkus);
    emitChange(specs, newSkus);
  };

  const updateSkuFields = (key: string, fields: Partial<SkuRow>) => {
    const newSkus = skus.map((s) => (s.key === key ? { ...s, ...fields } : s));
    setSkus(newSkus);
    emitChange(specs, newSkus);
  };

  // Sync SPU config to all SKUs
  const handleSyncSpuConfig = () => {
    if (skus.length === 0) {
      message.warning('暂无 SKU 可同步');
      return;
    }
    const newSkus = skus.map((s) => ({
      ...s,
      price: spuPrice ?? s.price,
      stock: spuStock ?? s.stock,
      taxRate: spuTaxRate ?? s.taxRate,
      status: spuStatus ?? s.status,
    }));
    setSkus(newSkus);
    emitChange(specs, newSkus);
    message.success(`已将 SPU 配置同步到 ${newSkus.length} 个 SKU`);
  };

  // Tech params
  const toggleExpand = (key: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const addTechParam = (skuKey: string) => {
    const newSkus = skus.map((s) => {
      if (s.key !== skuKey) return s;
      return {
        ...s,
        techParams: [...(s.techParams || []), { key: '', value: '' }],
      };
    });
    setSkus(newSkus);
    emitChange(specs, newSkus);
  };

  const updateTechParam = (skuKey: string, paramIdx: number, field: 'key' | 'value', val: string) => {
    const newSkus = skus.map((s) => {
      if (s.key !== skuKey) return s;
      const params = [...(s.techParams || [])];
      params[paramIdx] = { ...params[paramIdx], [field]: val };
      return { ...s, techParams: params };
    });
    setSkus(newSkus);
    emitChange(specs, newSkus);
  };

  const removeTechParam = (skuKey: string, paramIdx: number) => {
    const newSkus = skus.map((s) => {
      if (s.key !== skuKey) return s;
      return { ...s, techParams: (s.techParams || []).filter((_, i) => i !== paramIdx) };
    });
    setSkus(newSkus);
    emitChange(specs, newSkus);
  };

  // Batch operations
  const batchMenuItems: MenuProps['items'] = [
    {
      key: 'price',
      label: '批量设置价格',
      onClick: () => {
        const priceStr = window.prompt('批量设置价格 (¥)');
        if (priceStr === null) return;
        const price = Number(priceStr);
        if (isNaN(price)) { message.error('请输入有效数字'); return; }
        const newSkus = skus.map((s) => ({ ...s, price }));
        setSkus(newSkus);
        emitChange(specs, newSkus);
      },
    },
    {
      key: 'stock',
      label: '批量设置库存',
      onClick: () => {
        const stockStr = window.prompt('批量设置库存');
        if (stockStr === null) return;
        const stock = Number(stockStr);
        if (isNaN(stock)) { message.error('请输入有效数字'); return; }
        const newSkus = skus.map((s) => ({ ...s, stock }));
        setSkus(newSkus);
        emitChange(specs, newSkus);
      },
    },
    {
      key: 'tax',
      label: '批量设置税点',
      onClick: () => {
        const taxStr = window.prompt('批量设置税点 (%)');
        if (taxStr === null) return;
        const taxRate = Number(taxStr);
        if (isNaN(taxRate)) { message.error('请输入有效数字'); return; }
        const newSkus = skus.map((s) => ({ ...s, taxRate }));
        setSkus(newSkus);
        emitChange(specs, newSkus);
      },
    },
    {
      key: 'unit',
      label: '批量设置单位',
      onClick: () => {
        const unitStr = window.prompt('批量设置单位（如：件、箱、台）');
        if (unitStr === null) return;
        const newSkus = skus.map((s) => ({ ...s, unit: unitStr || null }));
        setSkus(newSkus);
        emitChange(specs, newSkus);
      },
    },
    {
      key: 'minOrder',
      label: '批量设置起订量',
      onClick: () => {
        const moStr = window.prompt('批量设置起订量');
        if (moStr === null) return;
        const minOrder = Number(moStr);
        if (isNaN(minOrder) || minOrder < 1) { message.error('请输入有效正整数'); return; }
        const newSkus = skus.map((s) => ({ ...s, minOrder }));
        setSkus(newSkus);
        emitChange(specs, newSkus);
      },
    },
    { type: 'divider' },
    {
      key: 'allOn',
      label: '全部上架',
      onClick: () => {
        const newSkus = skus.map((s) => ({ ...s, status: true }));
        setSkus(newSkus);
        emitChange(specs, newSkus);
      },
    },
    {
      key: 'allOff',
      label: '全部下架',
      onClick: () => {
        const newSkus = skus.map((s) => ({ ...s, status: false }));
        setSkus(newSkus);
        emitChange(specs, newSkus);
      },
    },
  ];

  const handleReset = () => {
    setSpecs([]);
    setSkus([]);
    setExpandedRows(new Set());
    emitChange([], []);
  };

  const isSingleMode = skus.length === 0;

  return (
    <>
    <div className="sku-matrix">
      {/* Single product mode: show SPU-level price/stock/tax when no SKUs */}
      {isSingleMode && (
        <div className="sku-matrix-single">
          <div className="single-mode-hint">
            未添加规格时为单品模式，价格/库存/税点直接设置在 SPU 级别
          </div>
          <div className="single-mode-fields">
            <div className="single-field">
              <label>价格 (¥)</label>
              <InputNumber
                size="small"
                min={0}
                precision={0}
                value={spuPrice}
                onChange={(v) => onSpuFieldChange?.('price', v)}
                placeholder="输入价格"
                style={{ width: '100%' }}
                controls={false}
              />
            </div>
            <div className="single-field">
              <label>库存</label>
              <InputNumber
                size="small"
                min={0}
                value={spuStock}
                onChange={(v) => onSpuFieldChange?.('stock', v)}
                placeholder="输入库存"
                style={{ width: '100%' }}
                controls={false}
              />
            </div>
            <div className="single-field">
              <label>税点 (%)</label>
              <InputNumber
                size="small"
                min={0}
                max={100}
                precision={1}
                value={spuTaxRate}
                onChange={(v) => onSpuFieldChange?.('taxRate', v)}
                placeholder="输入税点"
                style={{ width: '100%' }}
                controls={false}
              />
            </div>
          </div>
          {/* SPU-level tech params in single mode */}
          <div className="single-mode-tech-params">
            <div className="tech-params-header">
              <label>技术参数</label>
              <button
                className="tech-param-add-btn"
                onClick={() => {
                  const params = [...(spuTechParams || []), { key: '', value: '' }];
                  onSpuTechParamsChange?.(params);
                }}
              >
                <Plus size={12} /> 添加参数
              </button>
            </div>
            {(spuTechParams || []).map((param, idx) => (
              <div key={idx} className="tech-param-row">
                <Input
                  size="small"
                  value={param.key}
                  onChange={(e) => {
                    const params = [...(spuTechParams || [])];
                    params[idx] = { ...params[idx], key: e.target.value };
                    onSpuTechParamsChange?.(params);
                  }}
                  placeholder="参数名"
                  style={{ width: 120 }}
                />
                <Input
                  size="small"
                  value={param.value}
                  onChange={(e) => {
                    const params = [...(spuTechParams || [])];
                    params[idx] = { ...params[idx], value: e.target.value };
                    onSpuTechParamsChange?.(params);
                  }}
                  placeholder="参数值"
                  style={{ flex: 1 }}
                />
                <button
                  className="tech-param-remove-btn"
                  onClick={() => {
                    const params = (spuTechParams || []).filter((_, i) => i !== idx);
                    onSpuTechParamsChange?.(params);
                  }}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Spec Dimensions */}
      <div className="sku-matrix-specs">
        {specs.map((dim, dimIdx) => (
          <div key={dimIdx} className="spec-dim-row">
            <Input
              className="spec-dim-name"
              size="small"
              value={dim.name}
              onChange={(e) => updateSpecName(dimIdx, e.target.value)}
              placeholder="规格名"
            />
            <div className="spec-dim-values">
              {dim.values.map((val, vi) => (
                <span key={vi} className="spec-value-tag">
                  {val}
                  <button
                    className="spec-value-remove"
                    onClick={() => removeSpecValue(dimIdx, vi)}
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
              <Input
                className="spec-value-input"
                size="small"
                placeholder="输入后按回车添加"
                onPressEnter={(e) => {
                  addSpecValue(dimIdx, (e.target as HTMLInputElement).value);
                  (e.target as HTMLInputElement).value = '';
                }}
              />
            </div>
            <button
              className="spec-dim-delete"
              onClick={() => removeSpecDimension(dimIdx)}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        <div className="spec-actions">
          <button className="add-dimension-btn" onClick={addSpecDimension}>
            <Plus size={14} /> 添加新规格组
          </button>
          {specs.length > 0 && (
            <button className="reset-btn" onClick={handleReset}>
              <RotateCcw size={14} /> 重置规则
            </button>
          )}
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
                <th className="col-tax">税点 (%)</th>
                <th className="col-unit">单位</th>
                <th className="col-minorder">起订量</th>
                <th className="col-status">状态</th>
                <th className="col-expand"></th>
              </tr>
            </thead>
            <tbody>
              {skus.map((sku) => (
                <React.Fragment key={sku.key}>
                  <tr className={expandedRows.has(sku.key) ? 'row-expanded' : ''}>
                    <td className="col-img">
                      <div className="sku-images-grid">
                        {(sku.images || (sku.image ? [sku.image] : [])).map((imgUrl, imgIdx) => (
                          <div key={imgIdx} className="sku-thumb has-image" onClick={() => { setPreviewImage(imgUrl); setPreviewOpen(true); }} style={{ cursor: 'pointer' }}>
                            <img src={imgUrl} alt="" />
                            <button
                              className="sku-thumb-remove"
                              onClick={(e) => {
                                e.stopPropagation();
                                const currentImages = sku.images || (sku.image ? [sku.image] : []);
                                const newImages = currentImages.filter((_, i) => i !== imgIdx);
                                updateSkuFields(sku.key, { images: newImages, image: newImages[0] || '' });
                                if (imgUrl) deleteImage(imgUrl).catch(() => {});
                              }}
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ))}
                        {(sku.images || (sku.image ? [sku.image] : [])).length < 4 && (
                          <Upload
                            accept="image/*"
                            showUploadList={false}
                            customRequest={onImageUpload}
                            onChange={({ file }) => {
                              if (file.status === 'done') {
                                const url = (file.response as { url?: string })?.url;
                                if (url) {
                                  const currentImages = sku.images || (sku.image ? [sku.image] : []);
                                  const newImages = [...currentImages, url];
                                  updateSkuFields(sku.key, { images: newImages, image: newImages[0] || '' });
                                }
                              }
                            }}
                          >
                            <div className="sku-thumb">
                              <ImagePlus size={14} />
                            </div>
                          </Upload>
                        )}
                      </div>
                      {(sku.images || (sku.image ? [sku.image] : [])).length > 0 && (
                        <span className="sku-images-count">{(sku.images || (sku.image ? [sku.image] : [])).length}/4</span>
                      )}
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
                    <td className="col-tax">
                      <InputNumber
                        size="small"
                        min={0}
                        max={100}
                        precision={1}
                        value={sku.taxRate}
                        onChange={(v) => updateSkuField(sku.key, 'taxRate', v)}
                        placeholder="税点"
                        style={{ width: '100%' }}
                        controls={false}
                      />
                    </td>
                    <td className="col-unit">
                      <Input
                        size="small"
                        value={sku.unit || ''}
                        onChange={(e) => updateSkuField(sku.key, 'unit', e.target.value || null)}
                        placeholder="继承商品"
                        style={{ width: '100%' }}
                      />
                    </td>
                    <td className="col-minorder">
                      <InputNumber
                        size="small"
                        min={1}
                        precision={0}
                        value={sku.minOrder}
                        onChange={(v) => updateSkuField(sku.key, 'minOrder', v)}
                        placeholder="继承"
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
                    <td className="col-expand">
                      <button
                        className="expand-btn"
                        onClick={() => toggleExpand(sku.key)}
                        title="技术参数"
                      >
                        {expandedRows.has(sku.key) ? (
                          <ChevronDown size={16} />
                        ) : (
                          <ChevronRight size={16} />
                        )}
                      </button>
                    </td>
                  </tr>
                  {/* Expanded tech params */}
                  {expandedRows.has(sku.key) && (
                    <tr className="tech-params-row">
                      <td colSpan={specs.length + 7}>
                        <div className="tech-params-panel">
                          <span className="tech-params-title">SKU 级详细技术参数</span>
                          <div className="tech-params-grid">
                            {(sku.techParams || []).map((param, idx) => (
                              <div key={idx} className="tech-param-item">
                                <Input
                                  size="small"
                                  className="tech-param-key"
                                  value={param.key}
                                  onChange={(e) => updateTechParam(sku.key, idx, 'key', e.target.value)}
                                  placeholder="参数名"
                                />
                                <Input
                                  size="small"
                                  className="tech-param-value"
                                  value={param.value}
                                  onChange={(e) => updateTechParam(sku.key, idx, 'value', e.target.value)}
                                  placeholder="参数值"
                                />
                                <button
                                  className="tech-param-remove"
                                  onClick={() => removeTechParam(sku.key, idx)}
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            ))}
                          </div>
                          <button
                            className="add-param-btn"
                            onClick={() => addTechParam(sku.key)}
                          >
                            <Plus size={12} /> 添加参数
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>

          {/* Footer - replaced "继承SPU默认价格" with "一键同步SPU配置" */}
          <div className="sku-matrix-footer">
            <button className="sync-spu-btn" onClick={handleSyncSpuConfig}>
              <RefreshCw size={14} /> 一键同步SPU配置
            </button>
            <Dropdown menu={{ items: batchMenuItems }} trigger={['click']}>
              <button className="batch-btn">
                批量操作 <ChevronDown size={14} />
              </button>
            </Dropdown>
          </div>
        </div>
      )}
    </div>
      <Modal
        open={previewOpen}
        footer={null}
        onCancel={() => setPreviewOpen(false)}
        centered
        width={720}
      >
        <img src={previewImage} alt="preview" style={{ width: '100%' }} />
      </Modal>
    </>
  );
};

export default SkuMatrix;
export { SkuMatrix };
