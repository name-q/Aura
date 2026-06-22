import React, { useState, useEffect } from 'react';
import {
  Form, Input, Button, Cascader, Upload, message, Select, Tag, InputNumber, Switch, Modal, AutoComplete,
} from 'antd';
import {
  ArrowLeftOutlined, PlusOutlined, VideoCameraOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import {
  getProduct, createProduct, updateProduct, getCategoryTree, uploadImage, deleteImage,
  type Category,
} from '@/services/product';
import type { UploadFile, UploadProps } from 'antd/es/upload';
import RichEditor from '@/components/RichEditor';
import SkuMatrix, { type SpecDimension, type SkuRow } from '@/components/SkuMatrix';
import MobilePreview from './MobilePreview';

// 判断字符串是否为 cuid 格式
const isCuid = (str: string): boolean => /^c[a-z0-9]{24,}$/i.test(str);import './ProductForm.less';

const ProductForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [categoryTree, setCategoryTree] = useState<Category[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [, setVideoFile] = useState<UploadFile | null>(null);
  const [skuData, setSkuData] = useState<{ specs: SpecDimension[]; skus: SkuRow[] }>({ specs: [], skus: [] });
  const [spuPrice, setSpuPrice] = useState<number | null>(null);
  const [spuStock, setSpuStock] = useState<number>(0);
  const [spuTaxRate, setSpuTaxRate] = useState<number | null>(null);
  const [spuStatus, setSpuStatus] = useState<boolean>(true);
  const [spuTechParams, setSpuTechParams] = useState<{key: string; value: string}[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState('');
  const [detail, setDetail] = useState('');

  useEffect(() => {
    const init = async () => {
      const tree = await fetchCategoryTree();
      if (isEdit) fetchProduct(tree);
    };
    init();
  }, [id]);

  const fetchCategoryTree = async (): Promise<Category[]> => {
    try {
      const res: any = await getCategoryTree();
      const tree = res.data || [];
      setCategoryTree(tree);
      return tree;
    } catch (e: any) {
      message.error(e.message);
      return [];
    }
  };

  // 在分类树中根据叶子ID找到完整路径
  const findCategoryPath = (tree: Category[], targetId: string, path: string[] = []): string[] | null => {
    for (const node of tree) {
      const currentPath = [...path, node.id];
      if (node.id === targetId) return currentPath;
      if (node.children?.length) {
        const found = findCategoryPath(node.children, targetId, currentPath);
        if (found) return found;
      }
    }
    return null;
  };


  const fetchProduct = async (tree?: Category[]) => {
    try {
      const res: any = await getProduct(id!);
      const product = res.data;
      // 用分类树找到完整路径（Cascader 需要从根到叶的 ID 数组）
      const catTree = tree || categoryTree;
      let categoryPath: string[] | undefined;
      if (product.categoryId) {
        categoryPath = findCategoryPath(catTree, product.categoryId) || [product.categoryId];
      }
      form.setFieldsValue({
        name: product.name,
        categoryId: categoryPath,
        brand: product.brand,
        description: product.description,
        status: product.status,
        unit: product.unit || '件',
        minOrder: product.minOrder || 1,
      });
      setDetail(product.detail || '');
      // 单规格时从 SKU 读取 price/stock/taxRate
      const singleSku = (product.skus?.length === 1 && Object.keys(product.skus[0].specs || {}).length === 0) ? product.skus[0] : null;
      setSpuPrice(product.price != null ? Number(product.price) : singleSku ? Number(singleSku.price) : null);
      setSpuStock(product.stock ?? (singleSku ? singleSku.stock : 0));
      setSpuTaxRate(product.taxRate != null ? Number(product.taxRate) : singleSku ? Number(singleSku.taxRate) : null);
      setSpuStatus(product.status !== false);
      setSpuTechParams(Array.isArray(product.techParams) ? product.techParams : []);
      setTags(Array.isArray(product.tags) ? product.tags : []);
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
        setSkuData({
          specs: reconstructedSpecs,
          skus: product.skus.map((sku: any, idx: number) => ({
            key: sku.id || String(idx),
            specs: sku.specs || {},
            price: Number(sku.price),
            stock: sku.stock,
            skuCode: sku.barcode || '',
            image: sku.image,
            taxRate: sku.taxRate != null ? Number(sku.taxRate) : null,
            status: sku.status !== false,
            techParams: sku.techParams || [],
            images: sku.images || (sku.image ? [sku.image] : []),
            unit: sku.unit || null,
            minOrder: sku.minOrder != null ? Number(sku.minOrder) : null,
          })),
        });
      }
    } catch (e: any) {
      message.error(e.message);
    }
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

  const handlePreview = async (file: UploadFile) => {
    const url = file.url || file.response?.url || file.thumbUrl || '';
    setPreviewImage(url);
    setPreviewOpen(true);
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
        unit: values.unit || '件',
        minOrder: values.minOrder || 1,
        detail,
        tags,
        price: spuPrice || 0,
        stock: spuStock,
        taxRate: spuTaxRate,
        status: spuStatus,
        techParams: spuTechParams.length ? spuTechParams.filter(p => p.key || p.value) : null,
        skus: skuData.skus.map((s) => ({
          id: isCuid(s.key) ? s.key : undefined,
          specs: s.specs,
          price: s.price || 0,
          stock: s.stock,
          barcode: s.skuCode,
          image: s.image,
          taxRate: s.taxRate,
          status: s.status,
          techParams: s.techParams?.length ? s.techParams.filter((p: any) => p.key || p.value) : null,
          unit: s.unit || null,
          minOrder: s.minOrder ?? null,
          images: s.images?.length ? s.images : null,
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

              <div className="form-row">
                <Form.Item name="unit" label="计量单位" initialValue="件">
                  <AutoComplete
                    options={[
                      { value: '件' }, { value: '箱' }, { value: '台' }, { value: '套' },
                      { value: '米' }, { value: 'kg' }, { value: '桶' }, { value: '卷' },
                      { value: '盒' }, { value: '包' },
                    ]}
                    placeholder="选择或输入单位"
                  />
                </Form.Item>
                <Form.Item name="minOrder" label="最低起订量" initialValue={1}>
                  <InputNumber min={1} placeholder="最低起订量" style={{ width: '100%' }} />
                </Form.Item>
              </div>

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

          {/* 2. SPU Management (renamed from "SPU 媒体管理") */}
          <section className="form-section">
            <div className="section-header">
              <h3>SPU 管理</h3>
              <span className="section-hint">支持 JPG, PNG, MP4. 最大 50MB.</span>
            </div>
            <div className="media-grid">
              <Upload
                listType="picture-card"
                fileList={fileList}
                customRequest={handleUpload}
                onPreview={handlePreview}
                onRemove={(file) => {
                  const url = file.url || file.response?.url;
                  if (url) deleteImage(url).catch(() => {});
                }}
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

            {/* SPU-level fields: price, stock, taxRate, status */}
            <div className="spu-fields">
              <div className="spu-fields-title">SPU 基础配置</div>
              <div className="spu-fields-grid">
                <div className="spu-field">
                  <label>价格 (¥)</label>
                  <InputNumber
                    size="small"
                    min={0}
                    precision={0}
                    value={spuPrice}
                    onChange={(v) => setSpuPrice(v)}
                    placeholder="输入价格"
                    style={{ width: '100%' }}
                    controls={false}
                  />
                </div>
                <div className="spu-field">
                  <label>库存</label>
                  <InputNumber
                    size="small"
                    min={0}
                    value={spuStock}
                    onChange={(v) => setSpuStock(v ?? 0)}
                    placeholder="输入库存"
                    style={{ width: '100%' }}
                    controls={false}
                  />
                </div>
                <div className="spu-field">
                  <label>税点 (%)</label>
                  <InputNumber
                    size="small"
                    min={0}
                    max={100}
                    precision={1}
                    value={spuTaxRate}
                    onChange={(v) => setSpuTaxRate(v)}
                    placeholder="输入税点"
                    style={{ width: '100%' }}
                    controls={false}
                  />
                </div>
                <div className="spu-field">
                  <label>状态</label>
                  <div className="spu-status-switch">
                    <Switch
                      size="small"
                      checked={spuStatus}
                      onChange={(v) => setSpuStatus(v)}
                    />
                    <span className="spu-status-text">{spuStatus ? '上架' : '下架'}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Spec & SKU */}
          <section className="form-section">
            <div className="section-header">
              <h3>规格与SKU管理</h3>
            </div>
            <SkuMatrix
              value={skuData}
              onChange={setSkuData}
              onImageUpload={handleUpload}
              spuPrice={spuPrice}
              spuStock={spuStock}
              spuTaxRate={spuTaxRate}
              spuStatus={spuStatus}
              onSpuFieldChange={(field, val) => {
                if (field === 'price') setSpuPrice(val);
                else if (field === 'stock') setSpuStock(val as number ?? 0);
                else if (field === 'taxRate') setSpuTaxRate(val);
              }}
              spuTechParams={spuTechParams}
              onSpuTechParamsChange={setSpuTechParams}
            />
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
        <MobilePreview
          name={form.getFieldValue('name') || ''}
          description={form.getFieldValue('description') || ''}
          images={fileList}
          skuData={skuData}
          detail={detail}
        />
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
    </div>
  );
};

export default ProductForm;
