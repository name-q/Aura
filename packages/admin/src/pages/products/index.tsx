import React, { useState, useEffect } from 'react';
import {
  Table, Button, Space, Input, Select, Tag, message, Card, Image, Popconfirm, TreeSelect, Tooltip,
} from 'antd';
import {
  PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, PictureOutlined,
  CloudSyncOutlined, ReloadOutlined, LinkOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { getProducts, deleteProduct, batchUpdateStatus, getCategoryTree, retryImageTransfer, type Product, type Category } from '@/services/product';
import type { ColumnsType } from 'antd/es/table';
import './index.less';

const statusMap: Record<string, { text: string; color: string }> = {
  DRAFT: { text: '草稿', color: 'default' },
  ON_SALE: { text: '在售', color: 'success' },
  OFF_SALE: { text: '已下架', color: 'warning' },
};

const transferStatusMap: Record<string, { text: string; color: string }> = {
  pending: { text: '待转存', color: 'default' },
  transferring: { text: '转存中', color: 'processing' },
  done: { text: '已完成', color: 'success' },
  partial_failed: { text: '部分失败', color: 'error' },
  failed: { text: '转存失败', color: 'error' },
};

const platformMap: Record<string, { text: string; color: string }> = {
  jd: { text: '京东', color: '#e4393c' },
  taobao: { text: '淘宝', color: '#ff5000' },
  tmall: { text: '天猫', color: '#d4237a' },
};

const ProductList: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<string | undefined>();
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [imageTransferStatus, setImageTransferStatus] = useState<string | undefined>();
  const [sourcePlatform, setSourcePlatform] = useState<string | undefined>();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await getProducts({ page, pageSize, keyword, status, categoryId, imageTransferStatus, sourcePlatform });
      setData(res.data.items);
      setTotal(res.data.total);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [page, pageSize, status, categoryId, imageTransferStatus, sourcePlatform]);

  useEffect(() => {
    getCategoryTree().then((res: any) => {
      setCategories(res.data || []);
    }).catch(() => {});
  }, []);

  const handleSearch = () => {
    setPage(1);
    fetchData();
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProduct(id);
      message.success('删除成功');
      fetchData();
    } catch (e: any) {
      message.error(e.message);
    }
  };

  const handleBatchStatus = async (newStatus: string) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择商品');
      return;
    }
    try {
      await batchUpdateStatus(selectedRowKeys as string[], newStatus);
      message.success('操作成功');
      setSelectedRowKeys([]);
      fetchData();
    } catch (e: any) {
      message.error(e.message);
    }
  };

  const handleRetryTransfer = async (id: string) => {
    try {
      await retryImageTransfer(id);
      message.success('已重新提交转存任务');
      fetchData();
    } catch (e: any) {
      message.error(e.message);
    }
  };

  const columns: ColumnsType<Product> = [
    {
      title: '商品图片',
      dataIndex: 'images',
      width: 120,
      render: (images: Product['images']) => {
        const mainImg = images?.find((i) => i.type === 'MAIN') || images?.[0];
        return mainImg ? (
          <div className="product-img-cell">
            <Image src={mainImg.url} width={80} height={80} style={{ objectFit: 'cover', borderRadius: 8 }} />
          </div>
        ) : (
          <div className="product-img-placeholder">
            <PictureOutlined />
          </div>
        );
      },
    },
    {
      title: '商品名称',
      dataIndex: 'name',
      ellipsis: true,
      render: (name: string, record: Product) => (
        <div>
          <div>{name}</div>
          {record.sourcePlatform && (
            <Space size={4} style={{ marginTop: 4 }}>
              <Tag color={platformMap[record.sourcePlatform]?.color} style={{ fontSize: 11, lineHeight: '18px', padding: '0 4px' }}>
                {platformMap[record.sourcePlatform]?.text || record.sourcePlatform}
              </Tag>
              {record.sourceUrl && (
                <Tooltip title="查看来源">
                  <a href={record.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12 }}>
                    <LinkOutlined />
                  </a>
                </Tooltip>
              )}
            </Space>
          )}
        </div>
      ),
    },
    {
      title: '分类',
      dataIndex: ['category', 'name'],
      width: 120,
    },
    {
      title: '品牌',
      dataIndex: 'brand',
      width: 120,
    },
    {
      title: '价格区间',
      dataIndex: 'skus',
      width: 140,
      render: (skus: Product['skus']) => {
        if (!skus || skus.length === 0) return '-';
        const prices = skus.map((s) => Number(s.price));
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        return min === max ? `¥${min.toFixed(2)}` : `¥${min.toFixed(2)} ~ ¥${max.toFixed(2)}`;
      },
    },
    {
      title: '库存',
      dataIndex: 'skus',
      width: 80,
      render: (skus: Product['skus']) => {
        if (!skus) return 0;
        return skus.reduce((sum, s) => sum + s.stock, 0);
      },
    },
    {
      title: '销量',
      dataIndex: 'salesCount',
      width: 80,
      sorter: true,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s: string, record: Product) => (
        <Space direction="vertical" size={2}>
          <Tag color={statusMap[s]?.color}>{statusMap[s]?.text || s}</Tag>
          {record.imageTransferStatus && (
            <Tag
              color={transferStatusMap[record.imageTransferStatus]?.color}
              icon={record.imageTransferStatus === 'transferring' ? <CloudSyncOutlined spin /> : undefined}
              style={{ fontSize: 11, lineHeight: '18px', padding: '0 4px' }}
            >
              {transferStatusMap[record.imageTransferStatus]?.text || record.imageTransferStatus}
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: '操作',
      width: 170,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => navigate(`/products/edit/${record.id}`)}
          >
            编辑
          </Button>
          {record.imageTransferStatus && ['partial_failed', 'failed'].includes(record.imageTransferStatus) && (
            <Tooltip title="重试图片转存">
              <Button
                type="link"
                size="small"
                icon={<ReloadOutlined />}
                onClick={() => handleRetryTransfer(record.id)}
              />
            </Tooltip>
          )}
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="product-list-page">
      <Card bordered={false}>
        <div className="toolbar">
          <Space wrap>
            <Input
              placeholder="搜索商品名称/品牌"
              prefix={<SearchOutlined />}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={handleSearch}
              style={{ width: 240 }}
              allowClear
            />
            <Select
              placeholder="商品状态"
              value={status}
              onChange={setStatus}
              allowClear
              style={{ width: 120 }}
              options={[
                { value: 'DRAFT', label: '草稿' },
                { value: 'ON_SALE', label: '在售' },
                { value: 'OFF_SALE', label: '已下架' },
              ]}
            />
            <Select
              placeholder="图片转存"
              value={imageTransferStatus}
              onChange={(val) => { setImageTransferStatus(val); setPage(1); }}
              allowClear
              style={{ width: 120 }}
              options={[
                { value: 'pending', label: '待转存' },
                { value: 'transferring', label: '转存中' },
                { value: 'done', label: '已完成' },
                { value: 'partial_failed', label: '部分失败' },
                { value: 'failed', label: '转存失败' },
              ]}
            />
            <Select
              placeholder="来源平台"
              value={sourcePlatform}
              onChange={(val) => { setSourcePlatform(val); setPage(1); }}
              allowClear
              style={{ width: 120 }}
              options={[
                { value: 'jd', label: '京东' },
                { value: 'taobao', label: '淘宝' },
                { value: 'tmall', label: '天猫' },
              ]}
            />
            <TreeSelect
              placeholder="商品分类"
              value={categoryId}
              onChange={(val) => { setCategoryId(val); setPage(1); }}
              allowClear
              style={{ width: 160 }}
              treeData={categories.map((c) => ({
                title: c.name,
                value: c.id,
                children: c.children?.map((child) => ({
                  title: child.name,
                  value: child.id,
                })),
              }))}
              treeDefaultExpandAll
            />
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
              搜索
            </Button>
          </Space>
          <Space>
            {selectedRowKeys.length > 0 && (
              <>
                <Button onClick={() => handleBatchStatus('ON_SALE')}>批量上架</Button>
                <Button onClick={() => handleBatchStatus('OFF_SALE')}>批量下架</Button>
              </>
            )}
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/products/create')}>
              新增商品
            </Button>
          </Space>
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
          }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
        />
      </Card>
    </div>
  );
};

export default ProductList;
