import React, { useState, useEffect } from 'react';
import {
  Table, Card, Button, Space, Input, Select, Tag, Modal, Form, InputNumber, message, Image, Typography,
} from 'antd';
import {
  SearchOutlined, PlusOutlined, MinusOutlined, SettingOutlined,
} from '@ant-design/icons';
import request from '@/services/request';
import type { ColumnsType } from 'antd/es/table';

const { Text } = Typography;

interface InventoryItem {
  id: string;
  productId: string;
  productName: string;
  productImage: string | null;
  specs: Record<string, string>;
  barcode: string | null;
  stock: number;
  threshold: number;
  isLow: boolean;
  price: number;
}

const InventoryPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<InventoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [stockFilter, setStockFilter] = useState<string | undefined>();
  const [adjustModal, setAdjustModal] = useState(false);
  const [adjustType, setAdjustType] = useState<'IN' | 'OUT'>('IN');
  const [currentSku, setCurrentSku] = useState<InventoryItem | null>(null);
  const [thresholdModal, setThresholdModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const [thresholdForm] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await request.get('/inventory', {
        params: { page, pageSize, keyword, lowStock: stockFilter === 'low' ? 'true' : undefined },
      });
      setData(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (e: any) {
      message.error(e.message || '获取库存数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [page, pageSize, stockFilter]);

  const handleSearch = () => {
    setPage(1);
    fetchData();
  };

  const openAdjust = (record: InventoryItem, type: 'IN' | 'OUT') => {
    setCurrentSku(record);
    setAdjustType(type);
    form.resetFields();
    setAdjustModal(true);
  };

  const handleAdjust = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const endpoint = adjustType === 'IN' ? '/inventory/in' : '/inventory/out';
      await request.post(endpoint, {
        skuId: currentSku!.id,
        quantity: values.quantity,
        remark: values.remark || '',
      });
      message.success(adjustType === 'IN' ? '入库成功' : '出库成功');
      setAdjustModal(false);
      fetchData();
    } catch (e: any) {
      if (e.message) message.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleThreshold = async () => {
    try {
      const values = await thresholdForm.validateFields();
      setSubmitting(true);
      await request.put('/inventory/threshold', { threshold: values.threshold });
      message.success('预警阈值更新成功');
      setThresholdModal(false);
      fetchData();
    } catch (e: any) {
      if (e.message) message.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const getStockStatus = (stock: number, threshold: number) => {
    if (stock <= 0) return { text: '缺货', color: 'error' };
    if (stock <= threshold) return { text: '不足', color: 'warning' };
    if (stock <= threshold * 3) return { text: '正常', color: 'processing' };
    return { text: '充足', color: 'success' };
  };

  const columns: ColumnsType<InventoryItem> = [
    {
      title: '商品',
      dataIndex: 'productName',
      ellipsis: true,
      render: (name: string, record) => (
        <Space>
          {record.productImage ? (
            <Image src={record.productImage} width={40} height={40} style={{ objectFit: 'cover', borderRadius: 6 }} />
          ) : (
            <div style={{ width: 40, height: 40, background: '#f5f5f5', borderRadius: 6 }} />
          )}
          <div>
            <div style={{ fontWeight: 500 }}>{name}</div>
            {record.specs && Object.keys(record.specs).length > 0 && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {Object.entries(record.specs).map(([k, v]) => `${k}: ${v}`).join(' / ')}
              </Text>
            )}
          </div>
        </Space>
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
      width: 100,
      sorter: (a, b) => a.stock - b.stock,
      render: (stock: number) => (
        <Text strong style={{ fontSize: 16 }}>{stock}</Text>
      ),
    },
    {
      title: '预警值',
      dataIndex: 'threshold',
      width: 80,
    },
    {
      title: '状态',
      width: 80,
      render: (_, record) => {
        const status = getStockStatus(record.stock, record.threshold);
        return <Tag color={status.color}>{status.text}</Tag>;
      },
    },
    {
      title: '操作',
      width: 160,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<PlusOutlined />}
            onClick={() => openAdjust(record, 'IN')}
          >
            入库
          </Button>
          <Button
            type="link"
            size="small"
            danger
            icon={<MinusOutlined />}
            onClick={() => openAdjust(record, 'OUT')}
          >
            出库
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card bordered={false}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
          <div>
            <h3 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 600 }}>库存管理</h3>
            <Text type="secondary">管理商品 SKU 库存，设置预警阈值</Text>
          </div>
          <Space>
            <Input
              placeholder="搜索商品名称/条码"
              prefix={<SearchOutlined />}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={handleSearch}
              style={{ width: 200 }}
              allowClear
            />
            <Select
              placeholder="库存状态"
              value={stockFilter}
              onChange={setStockFilter}
              allowClear
              style={{ width: 120 }}
              options={[
                { value: 'low', label: '库存不足' },
                { value: 'all', label: '全部' },
              ]}
            />
            <Button icon={<SettingOutlined />} onClick={() => { thresholdForm.resetFields(); setThresholdModal(true); }}>
              预警设置
            </Button>
          </Space>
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

      {/* 入库/出库弹窗 */}
      <Modal
        title={`${adjustType === 'IN' ? '入库' : '出库'} - ${currentSku?.productName || ''}`}
        open={adjustModal}
        onOk={handleAdjust}
        onCancel={() => setAdjustModal(false)}
        confirmLoading={submitting}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item label="当前库存">
            <Text strong style={{ fontSize: 16 }}>{currentSku?.stock ?? 0}</Text>
          </Form.Item>
          <Form.Item
            name="quantity"
            label={adjustType === 'IN' ? '入库数量' : '出库数量'}
            rules={[{ required: true, message: '请输入数量' }]}
          >
            <InputNumber min={1} max={adjustType === 'OUT' ? currentSku?.stock : 99999} style={{ width: '100%' }} placeholder="请输入数量" />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} placeholder="操作备注（可选）" maxLength={200} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 预警阈值设置 */}
      <Modal
        title="库存预警设置"
        open={thresholdModal}
        onOk={handleThreshold}
        onCancel={() => setThresholdModal(false)}
        confirmLoading={submitting}
        destroyOnHidden
      >
        <Form form={thresholdForm} layout="vertical">
          <Form.Item
            name="threshold"
            label="全局预警阈值"
            extra="当 SKU 库存低于此值时显示为「不足」状态"
            rules={[{ required: true, message: '请输入阈值' }]}
            initialValue={10}
          >
            <InputNumber min={0} max={9999} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default InventoryPage;
