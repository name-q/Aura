import React, { useState, useEffect } from 'react';
import {
  Table, Button, Space, Card, message, Modal, Form, InputNumber, Input, Tag, Image, Switch, Typography,
} from 'antd';
import {
  PlusOutlined, MinusOutlined, WarningOutlined, HistoryOutlined,
} from '@ant-design/icons';
import { getInventory, stockIn, stockOut, getStockLogs, type InventoryItem, type StockLog } from '@/services/inventory';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import './index.less';

const { Text } = Typography;

const InventoryPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<InventoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // 出入库弹窗
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [stockType, setStockType] = useState<'in' | 'out'>('in');
  const [selectedSku, setSelectedSku] = useState<InventoryItem | null>(null);
  const [stockForm] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  // 日志弹窗
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logs, setLogs] = useState<StockLog[]>([]);
  const [logLoading, setLogLoading] = useState(false);
  const [logSkuName, setLogSkuName] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await getInventory({ page, pageSize, keyword, lowStock: lowStockOnly });
      setData(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (e: any) {
      message.error(e.message || '获取库存列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [page, pageSize, lowStockOnly]);

  const handleSearch = () => {
    setPage(1);
    fetchData();
  };

  const openStockModal = (record: InventoryItem, type: 'in' | 'out') => {
    setSelectedSku(record);
    setStockType(type);
    stockForm.resetFields();
    setStockModalOpen(true);
  };

  const handleStockSubmit = async () => {
    try {
      const values = await stockForm.validateFields();
      setSubmitting(true);
      const fn = stockType === 'in' ? stockIn : stockOut;
      await fn({
        skuId: selectedSku!.id,
        quantity: values.quantity,
        remark: values.remark || '',
      });
      message.success(stockType === 'in' ? '入库成功' : '出库成功');
      setStockModalOpen(false);
      fetchData();
    } catch (e: any) {
      if (e.message) message.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openLogs = async (record: InventoryItem) => {
    setLogSkuName(`${record.productName} - ${formatSpecs(record.specs)}`);
    setLogModalOpen(true);
    setLogLoading(true);
    try {
      const res: any = await getStockLogs({ skuId: record.id, pageSize: 50 });
      setLogs(res.data?.items || []);
    } catch (e: any) {
      message.error(e.message || '获取日志失败');
    } finally {
      setLogLoading(false);
    }
  };

  const formatSpecs = (specs: Record<string, string>) => {
    if (!specs || typeof specs !== 'object') return '-';
    return Object.entries(specs).map(([k, v]) => `${k}: ${v}`).join(', ');
  };

  const columns: ColumnsType<InventoryItem> = [
    {
      title: '商品',
      key: 'product',
      width: 280,
      render: (_, record) => (
        <div className="product-cell">
          {record.productImage ? (
            <Image src={record.productImage} width={40} height={40} style={{ objectFit: 'cover', borderRadius: 6 }} />
          ) : (
            <div className="img-placeholder" />
          )}
          <div className="product-info">
            <Text strong ellipsis style={{ maxWidth: 180 }}>{record.productName}</Text>
            <Text type="secondary" style={{ fontSize: 12 }}>{formatSpecs(record.specs)}</Text>
          </div>
        </div>
      ),
    },
    {
      title: '条码',
      dataIndex: 'barcode',
      width: 140,
      render: (v: string) => v || <Text type="secondary">-</Text>,
    },
    {
      title: '当前库存',
      dataIndex: 'stock',
      width: 120,
      render: (stock: number, record) => (
        <span style={{ color: record.isLow ? '#ff4d4f' : undefined, fontWeight: 600 }}>
          {record.isLow && <WarningOutlined style={{ marginRight: 4 }} />}
          {stock}
        </span>
      ),
      sorter: (a, b) => a.stock - b.stock,
    },
    {
      title: '预警阈值',
      dataIndex: 'threshold',
      width: 100,
    },
    {
      title: '状态',
      key: 'status',
      width: 80,
      render: (_, record) => (
        record.isLow
          ? <Tag color="error">库存不足</Tag>
          : <Tag color="success">正常</Tag>
      ),
    },
    {
      title: '操作',
      width: 220,
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<PlusOutlined />} onClick={() => openStockModal(record, 'in')}>
            入库
          </Button>
          <Button type="link" size="small" icon={<MinusOutlined />} onClick={() => openStockModal(record, 'out')}>
            出库
          </Button>
          <Button type="link" size="small" icon={<HistoryOutlined />} onClick={() => openLogs(record)}>
            记录
          </Button>
        </Space>
      ),
    },
  ];

  const logColumns: ColumnsType<StockLog> = [
    {
      title: '类型',
      dataIndex: 'type',
      width: 80,
      render: (type: string) => (
        <Tag color={type === 'IN' ? 'green' : type === 'OUT' ? 'red' : 'blue'}>
          {type === 'IN' ? '入库' : type === 'OUT' ? '出库' : '调整'}
        </Tag>
      ),
    },
    { title: '数量', dataIndex: 'quantity', width: 80 },
    { title: '操作后库存', dataIndex: 'stockAfter', width: 100 },
    { title: '备注', dataIndex: 'remark', ellipsis: true },
    {
      title: '时间',
      dataIndex: 'createdAt',
      width: 150,
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
  ];

  return (
    <div className="inventory-page">
      <Card bordered={false}>
        <div className="toolbar">
          <div className="toolbar-left">
            <h3>库存管理</h3>
            <Space style={{ marginTop: 12 }}>
              <Input.Search
                placeholder="搜索商品名称/条码"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onSearch={handleSearch}
                style={{ width: 240 }}
                allowClear
              />
              <span className="filter-switch">
                <Switch checked={lowStockOnly} onChange={setLowStockOnly} size="small" />
                <Text type="secondary" style={{ marginLeft: 6 }}>仅显示库存预警</Text>
              </span>
            </Space>
          </div>
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      </Card>

      {/* 出入库弹窗 */}
      <Modal
        title={stockType === 'in' ? '入库操作' : '出库操作'}
        open={stockModalOpen}
        onOk={handleStockSubmit}
        onCancel={() => setStockModalOpen(false)}
        confirmLoading={submitting}
        destroyOnClose
      >
        {selectedSku && (
          <div className="stock-modal-info">
            <Text strong>{selectedSku.productName}</Text>
            <Text type="secondary"> - {formatSpecs(selectedSku.specs)}</Text>
            <div style={{ marginTop: 4 }}>
              <Text type="secondary">当前库存: </Text>
              <Text strong>{selectedSku.stock}</Text>
            </div>
          </div>
        )}
        <Form form={stockForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="quantity"
            label="数量"
            rules={[
              { required: true, message: '请输入数量' },
              { type: 'number', min: 1, message: '数量必须大于 0' },
            ]}
          >
            <InputNumber min={1} style={{ width: '100%' }} placeholder="请输入数量" />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} placeholder="操作备注（可选）" maxLength={200} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 日志弹窗 */}
      <Modal
        title={`出入库记录 - ${logSkuName}`}
        open={logModalOpen}
        onCancel={() => setLogModalOpen(false)}
        footer={null}
        width={640}
      >
        <Table
          rowKey="id"
          columns={logColumns}
          dataSource={logs}
          loading={logLoading}
          pagination={false}
          size="small"
        />
      </Modal>
    </div>
  );
};

export default InventoryPage;
