import React, { useState, useEffect } from 'react';
import {
  Form, Input, Select, Button, Card, Space, InputNumber, Upload, message, Table,
} from 'antd';
import { PlusOutlined, DeleteOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { getProduct, createProduct, updateProduct, getCategories, uploadImage, type Category } from '@/services/product';
import type { UploadFile, UploadProps } from 'antd/es/upload';
import './ProductForm.less';

interface SkuRow {
  key: string;
  specs: Record<string, string>;
  price: number;
  stock: number;
  barcode?: string;
  taxRate: number;
}

const ProductForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [skus, setSkus] = useState<SkuRow[]>([{ key: '1', specs: {}, price: 0, stock: 0, taxRate: 13 }]);

  useEffect(() => {
    fetchCategories();
    if (isEdit) fetchProduct();
  }, [id]);

  const fetchCategories = async () => {
    try {
      const res: any = await getCategories();
      setCategories(res.data);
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
        categoryId: product.categoryId,
        brand: product.brand,
        description: product.description,
        detail: product.detail,
        status: product.status,
        sort: product.sort,
      });
      if (product.images?.length) {
        setFileList(
          product.images.map((img: any) => ({
            uid: img.id,
            name: img.url.split('/').pop(),
            status: 'done',
            url: img.url,
          }))
        );
      }
      if (product.skus?.length) {
        setSkus(
          product.skus.map((sku: any, idx: number) => ({
            key: sku.id || String(idx),
            specs: sku.specs || {},
            price: Number(sku.price),
            stock: sku.stock,
            barcode: sku.barcode,
            taxRate: sku.taxRate ?? 13,
          }))
        );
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

      const payload = {
        ...values,
        skus: skus.map((s) => ({
          specs: s.specs,
          price: s.price,
          stock: s.stock,
          barcode: s.barcode,
          taxRate: s.taxRate,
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
      if (e.errorFields) return; // form validation
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const addSku = () => {
    setSkus([...skus, { key: Date.now().toString(), specs: {}, price: 0, stock: 0, taxRate: 13 }]);
  };

  const removeSku = (key: string) => {
    if (skus.length <= 1) return;
    setSkus(skus.filter((s) => s.key !== key));
  };

  const updateSku = (key: string, field: string, value: any) => {
    setSkus(skus.map((s) => (s.key === key ? { ...s, [field]: value } : s)));
  };

  const skuColumns = [
    {
      title: '规格描述',
      dataIndex: 'specs',
      render: (_: any, record: SkuRow) => (
        <Input
          placeholder="如: 黑色/L"
          value={Object.values(record.specs).join('/')}
          onChange={(e) => {
            const parts = e.target.value.split('/');
            const specs: Record<string, string> = {};
            parts.forEach((p, i) => { specs[`规格${i + 1}`] = p; });
            updateSku(record.key, 'specs', specs);
          }}
        />
      ),
    },
    {
      title: '价格 (¥)',
      dataIndex: 'price',
      width: 130,
      render: (_: any, record: SkuRow) => (
        <InputNumber
          min={0}
          precision={2}
          value={record.price}
          onChange={(v) => updateSku(record.key, 'price', v || 0)}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      title: '库存',
      dataIndex: 'stock',
      width: 100,
      render: (_: any, record: SkuRow) => (
        <InputNumber
          min={0}
          value={record.stock}
          onChange={(v) => updateSku(record.key, 'stock', v || 0)}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      title: '税率 (%)',
      dataIndex: 'taxRate',
      width: 100,
      render: (_: any, record: SkuRow) => (
        <InputNumber
          min={0}
          max={100}
          value={record.taxRate}
          onChange={(v) => updateSku(record.key, 'taxRate', v ?? 13)}
          style={{ width: '100%' }}
          placeholder="13"
        />
      ),
    },
    {
      title: '条码',
      dataIndex: 'barcode',
      width: 150,
      render: (_: any, record: SkuRow) => (
        <Input
          placeholder="可选"
          value={record.barcode}
          onChange={(e) => updateSku(record.key, 'barcode', e.target.value)}
        />
      ),
    },
    {
      title: '',
      width: 50,
      render: (_: any, record: SkuRow) => (
        <Button
          type="text"
          danger
          icon={<DeleteOutlined />}
          onClick={() => removeSku(record.key)}
          disabled={skus.length <= 1}
        />
      ),
    },
  ];

  return (
    <div className="product-form-page">
      <div className="page-header">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/products/list')}>
          返回
        </Button>
        <h2>{isEdit ? '编辑商品' : '新增商品'}</h2>
      </div>

      <Card title="基本信息" bordered={false}>
        <Form form={form} layout="vertical" style={{ maxWidth: 800 }}>
          <Form.Item name="name" label="商品名称" rules={[{ required: true, message: '请输入商品名称' }]}>
            <Input placeholder="请输入商品名称" />
          </Form.Item>
          <Space size="large" style={{ display: 'flex' }}>
            <Form.Item name="categoryId" label="商品分类" rules={[{ required: true, message: '请选择分类' }]}>
              <Select
                placeholder="请选择分类"
                style={{ width: 200 }}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
              />
            </Form.Item>
            <Form.Item name="brand" label="品牌">
              <Input placeholder="品牌名称" style={{ width: 200 }} />
            </Form.Item>
            <Form.Item name="status" label="状态" initialValue="DRAFT">
              <Select
                style={{ width: 120 }}
                options={[
                  { value: 'DRAFT', label: '草稿' },
                  { value: 'ON_SALE', label: '上架' },
                  { value: 'OFF_SALE', label: '下架' },
                ]}
              />
            </Form.Item>
          </Space>
          <Form.Item name="description" label="商品简介">
            <Input.TextArea rows={3} placeholder="简短描述" />
          </Form.Item>
          <Form.Item name="detail" label="商品详情">
            <Input.TextArea rows={6} placeholder="详细描述（支持 HTML）" />
          </Form.Item>
          <Form.Item name="sort" label="排序" initialValue={0}>
            <InputNumber min={0} />
          </Form.Item>
        </Form>
      </Card>

      <Card title="商品图片" bordered={false} style={{ marginTop: 16 }}>
        <Upload
          listType="picture-card"
          fileList={fileList}
          customRequest={handleUpload}
          onChange={({ fileList: fl }) => setFileList(fl)}
          accept="image/*"
          maxCount={10}
        >
          {fileList.length < 10 && (
            <div>
              <PlusOutlined />
              <div style={{ marginTop: 8 }}>上传</div>
            </div>
          )}
        </Upload>
        <p style={{ color: '#999', marginTop: 8 }}>第一张为主图，最多 10 张</p>
      </Card>

      <Card title="SKU 规格" bordered={false} style={{ marginTop: 16 }}>
        <Table
          rowKey="key"
          columns={skuColumns}
          dataSource={skus}
          pagination={false}
          size="small"
        />
        <Button type="dashed" onClick={addSku} icon={<PlusOutlined />} style={{ marginTop: 12, width: '100%' }}>
          添加规格
        </Button>
      </Card>

      <div className="form-actions">
        <Space>
          <Button onClick={() => navigate('/products/list')}>取消</Button>
          <Button type="primary" loading={loading} onClick={handleSubmit}>
            {isEdit ? '保存修改' : '创建商品'}
          </Button>
        </Space>
      </div>
    </div>
  );
};

export default ProductForm;
