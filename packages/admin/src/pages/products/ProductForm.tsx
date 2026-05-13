import React, { useState, useEffect } from 'react';
import {
  Form, Input, Button, Cascader, Upload, message, Switch, Tag, Select,
} from 'antd';
import {
  ArrowLeftOutlined, PlusOutlined, DeleteOutlined, VideoCameraOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import {
  getProduct, createProduct, updateProduct, getCategoryTree, uploadImage,
  type Category,
} from '@/services/product';
import type { UploadFile, UploadProps } from 'antd/es/upload';
import RichEditor from '@/components/RichEditor';
import './ProductForm.less';

interface SkuRow {
  key: string;
  specs: Record<string, string>;
  price: number | null;
  stock: number;
  skuCode: string;
  image?: string;
  status: boolean;
}

interface SpecDimension {
  name: string;
  values: string[];
}

const ProductForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [categoryTree, setCategoryTree] = useState<Category[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [, setVideoFile] = useState<UploadFile | null>(null);
  const [skus, setSkus] = useState<SkuRow[]>([]);
  const [specs, setSpecs] = useState<SpecDimension[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [detail, setDetail] = useState('');

  useEffect(() => {
    fetchCategoryTree();
    if (isEdit) fetchProduct();
  }, [id]);

  // Generate SKU combinations when specs change
  useEffect(() => {
    generateSkus();
  }, [specs]);

  const fetchCategoryTree = async () => {
    try {
      const res: any = await getCategoryTree();
      setCategoryTree(res.data || []);
    } catch (e: any) {
      message.error(e.message);
    }
  };

  const fetchProduct = async () => {
    try {
      const res: any = await getProduct(id!);
      const product = res.data;
      form.setFieldsValue({
        name: product.name,
        categoryId: product.categoryId ? [product.categoryId] : undefined,
        brand: product.brand,
        description: product.description,
        status: product.status,
      });
      setDetail(product.detail || '');
      if (product.images?.length) {
        setFileList(
          product.images.map((img: any) => ({
            uid: img.id,
            name: img.url.split('/').pop(),
            status: 'done' as const,
            url: img.url,
          }))
        );
      }
      if (product.skus?.length) {
        // Reconstruct specs from SKU data
        const specMap = new Map<string, Set<string>>();
        product.skus.forEach((sku: any) => {
          Object.entries(sku.specs || {}).forEach(([k, v]) => {
            if (!specMap.has(k)) specMap.set(k, new Set());
            specMap.get(k)!.add(v as string);
          });
        });
        const reconstructedSpecs: SpecDimension[] = [];
        specMap.forEach((values, name) => {
          reconstructedSpecs.push({ name, values: Array.from(values) });
        });
        setSpecs(reconstructedSpecs);
        setSkus(
          product.skus.map((sku: any, idx: number) => ({
            key: sku.id || String(idx),
            specs: sku.specs || {},
            price: Number(sku.price),
            stock: sku.stock,
            skuCode: sku.barcode || '',
            image: sku.image,
            status: sku.status !== false,
          }))
        );
      }
    } catch (e: any) {
      message.error(e.message);
    }
  };

  const generateSkus = () => {
    if (specs.length === 0 || specs.every((s) => s.values.length === 0)) {
      return;
    }
    // Cartesian product
    const combinations: Record<string, string>[] = specs.reduce<Record<string, string>[]>(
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
      return combinations.map((combo) => {
        const comboKey = Object.values(combo).join('-');
        const existing = prev.find(
          (s) => Object.values(s.specs).join('-') === comboKey,
        );
        return existing || {
          key: comboKey + Date.now(),
          specs: combo,
          price: null,
          stock: 0,
          skuCode: '',
          status: true,
        };
      });
    });
  };

  const handleUpload: UploadProps['customRequest'] = async (options) => {
    const { file, onSuccess, onError } = options;
    try {
      const res: any = await uploadImage(file as File);
      onSuccess?.(res.data);
    } catch (e: any) {
      onError?.(e);
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      const images = fileList
        .filter((f) => f.status === 'done')
        .map((f, idx) => ({
          url: f.response?.url || f.url,
          sort: idx,
          type: idx === 0 ? 'MAIN' : 'DETAIL',
        }));

      const categoryId = Array.isArray(values.categoryId)
        ? values.categoryId[values.categoryId.length - 1]
        : values.categoryId;

      const payload = {
        ...values,
        categoryId,
        detail,
        tags,
        skus: skus.map((s) => ({
          specs: s.specs,
          price: s.price || 0,
          stock: s.stock,
          barcode: s.skuCode,
          image: s.image,
          status: s.status,
        })),
        images,
      };

      if (isEdit) {
        await updateProduct(id!, payload);
        message.success('更新成功');
      } else {
        await createProduct(payload);
        message.success('创建成功');
      }
      navigate('/products/list');
    } catch (e: any) {
      if (e.errorFields) return;
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTagAdd = () => {
    const val = tagInput.trim();
    if (val && !tags.includes(val)) {
      setTags([...tags, val]);
    }
    setTagInput('');
  };

  const convertCategoryTree = (list: Category[]): any[] => {
    return list.map((c) => ({
      value: c.id,
      label: c.name,
      children: c.children?.length ? convertCategoryTree(c.children) : undefined,
    }));
  };

  // Spec management
  const addSpecDimension = () => {
    setSpecs([...specs, { name: `规格名${specs.length + 1}`, values: [] }]);
  };

  const updateSpecName = (index: number, name: string) => {
    const updated = [...specs];
    updated[index] = { ...updated[index], name };
    setSpecs(updated);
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
    }
  };

  const removeSpecValue = (dimIndex: number, valIndex: number) => {
    const updated = [...specs];
    updated[dimIndex] = {
      ...updated[dimIndex],
      values: updated[dimIndex].values.filter((_, i) => i !== valIndex),
    };
    setSpecs(updated);
  };

  const removeSpecDimension = (index: number) => {
    setSpecs(specs.filter((_, i) => i !== index));
  };

  const updateSkuField = (key: string, field: keyof SkuRow, value: any) => {
    setSkus(skus.map((s) => (s.key === key ? { ...s, [field]: value } : s)));
  };

  return (
    <div className="product-form-page">
      {/* Page Header */}
      <div className="page-header">
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/products/list')}
        />
        <h2>{isEdit ? '编辑商品' : '添加商品'}</h2>
        <div className="header-actions">
          <Button onClick={() => navigate('/products/list')}>取消</Button>
          <Button type="primary" loading={loading} onClick={handleSubmit}>
            {isEdit ? '保存修改' : '发布商品'}
          </Button>
        </div>
      </div>

      <div className="product-form-content">
        {/* Main Content */}
        <div className="product-form-main">
          {/* 1. Basic Info */}
          <section className="form-section">
            <div className="section-header">
              <h3>基础信息</h3>
            </div>
            <Form form={form} layout="vertical" className="basic-info-form">
              <Form.Item
                name="name"
                label="商品名称"
                rules={[{ required: true, message: '请输入商品名称' }]}
              >
                <Input placeholder="输入商品名称" />
              </Form.Item>

              <div className="form-row">
                <Form.Item name="categoryId" label="所属分类" rules={[{ required: true, message: '请选择分类' }]}>
                  <Cascader
                    options={convertCategoryTree(categoryTree)}
                    placeholder="选择商品分类"
                    changeOnSelect
                  />
                </Form.Item>
                <Form.Item name="brand" label="品牌关联">
                  <Select placeholder="选择品牌" allowClear>
                    <Select.Option value="aura">Aura Acoustics</Select.Option>
                    <Select.Option value="third">第三方品牌</Select.Option>
                  </Select>
                </Form.Item>
              </div>

              <Form.Item name="description" label="商品简介">
                <Input.TextArea rows={3} placeholder="简短描述商品特点" />
              </Form.Item>

              <div className="tags-field">
                <label className="field-label">商品标签 (Tags)</label>
                <div className="tags-input-wrapper">
                  {tags.map((tag) => (
                    <Tag
                      key={tag}
                      closable
                      onClose={() => setTags(tags.filter((t) => t !== tag))}
                    >
                      {tag}
                    </Tag>
                  ))}
                  <Input
                    className="tag-input"
                    placeholder="输入标签并回车..."
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onPressEnter={handleTagAdd}
                    onBlur={handleTagAdd}
                  />
                </div>
              </div>
            </Form>
          </section>

          {/* 2. Media Management */}
          <section className="form-section">
            <div className="section-header">
              <h3>SPU 媒体管理</h3>
              <span className="section-hint">支持 JPG, PNG, MP4. 最大 50MB.</span>
            </div>
            <div className="media-grid">
              <Upload
                listType="picture-card"
                fileList={fileList}
                customRequest={handleUpload}
                onChange={({ fileList: fl }) => setFileList(fl)}
                accept="image/*"
                maxCount={10}
                className="media-upload"
              >
                {fileList.length < 10 && (
                  <div className="upload-trigger">
                    <PlusOutlined />
                    <span>添加图片</span>
                  </div>
                )}
              </Upload>
              <div className="video-upload-area">
                <Upload
                  accept="video/*"
                  maxCount={1}
                  customRequest={handleUpload}
                  showUploadList={false}
                  onChange={({ file }) => {
                    if (file.status === 'done') setVideoFile(file);
                  }}
                >
                  <div className="video-trigger">
                    <VideoCameraOutlined />
                    <span>添加 SPU 视频</span>
                  </div>
                </Upload>
              </div>
            </div>
          </section>

          {/* 3. Spec & SKU */}
          <section className="form-section">
            <div className="section-header">
              <h3>规格与SKU管理</h3>
              <Button
                type="text"
                size="small"
                onClick={() => { setSpecs([]); setSkus([]); }}
              >
                重置规则
              </Button>
            </div>

            {/* Spec dimensions */}
            <div className="spec-dimensions">
              {specs.map((dim, dimIdx) => (
                <div key={dimIdx} className="spec-row">
                  <Input
                    className="spec-name-input"
                    value={dim.name}
                    onChange={(e) => updateSpecName(dimIdx, e.target.value)}
                  />
                  <div className="spec-values">
                    {dim.values.map((val, valIdx) => (
                      <Tag
                        key={val}
                        closable
                        onClose={() => removeSpecValue(dimIdx, valIdx)}
                      >
                        {val}
                      </Tag>
                    ))}
                    <Input
                      className="spec-value-input"
                      placeholder="添加属性"
                      size="small"
                      onPressEnter={(e) => {
                        addSpecValue(dimIdx, (e.target as HTMLInputElement).value);
                        (e.target as HTMLInputElement).value = '';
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
              <Button
                type="dashed"
                size="small"
                icon={<PlusOutlined />}
                onClick={addSpecDimension}
                className="add-spec-btn"
              >
                添加新规格组
              </Button>
            </div>

            {/* SKU Table */}
            {skus.length > 0 && (
              <div className="sku-table-wrapper">
                <table className="sku-table">
                  <thead>
                    <tr>
                      <th className="col-img">图片</th>
                      {specs.map((dim) => (
                        <th key={dim.name}>{dim.name}</th>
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
                            customRequest={handleUpload}
                            onChange={({ file }) => {
                              if (file.status === 'done') {
                                updateSkuField(sku.key, 'image', file.response?.url);
                              }
                            }}
                          >
                            <div className="sku-img-cell">
                              {sku.image ? (
                                <img src={sku.image} alt="" />
                              ) : (
                                <PlusOutlined />
                              )}
                            </div>
                          </Upload>
                        </td>
                        {specs.map((dim) => (
                          <td key={dim.name}>{sku.specs[dim.name]}</td>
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
                          <Input
                            size="small"
                            type="number"
                            value={sku.price ?? ''}
                            onChange={(e) => updateSkuField(sku.key, 'price', e.target.value ? Number(e.target.value) : null)}
                            placeholder="价格"
                          />
                        </td>
                        <td className="col-stock">
                          <Input
                            size="small"
                            type="number"
                            value={sku.stock}
                            onChange={(e) => updateSkuField(sku.key, 'stock', Number(e.target.value) || 0)}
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
              </div>
            )}
          </section>

          {/* 4. Rich Text Description */}
          <section className="form-section">
            <div className="section-header">
              <h3>图文描述</h3>
            </div>
            <RichEditor
              value={detail}
              onChange={setDetail}
              placeholder="在这里输入商品详情图文描述..."
            />
          </section>
        </div>

        {/* Right Column: Mobile Preview */}
        <div className="product-form-preview">
          <div className="preview-label">
            <span className="preview-line" />
            <span className="preview-text">终端呈现预览</span>
            <span className="preview-line" />
          </div>
          <div className="phone-frame">
            <div className="phone-notch" />
            <div className="phone-content">
              {/* Image carousel preview */}
              {fileList.length > 0 && fileList[0].url && (
                <div className="preview-hero">
                  <img src={fileList[0].url || fileList[0].thumbUrl} alt="" />
                </div>
              )}
              {/* Product info */}
              <div className="preview-info">
                <h4 className="preview-title">{form.getFieldValue('name') || '商品名称'}</h4>
                <p className="preview-desc">{form.getFieldValue('description') || '商品描述'}</p>
                {skus.length > 0 && skus[0].price && (
                  <div className="preview-price">¥{skus[0].price}</div>
                )}
              </div>
              {/* Rich text preview */}
              <div
                className="preview-detail"
                dangerouslySetInnerHTML={{ __html: detail }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductForm;
