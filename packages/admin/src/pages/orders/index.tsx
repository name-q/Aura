import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Input, Select, Tag, Card, message } from 'antd';
import { SearchOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { getOrders, type Order } from '@/services/order';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';

const statusMap: Record<string, { text: string; color: string }> = {
  PENDING_PAYMENT: { text: '待付款', color: 'default' },
  PENDING_SHIPMENT: { text: '待发货', color: 'processing' },
  SHIPPED: { text: '已发货', color: 'cyan' },
  COMPLETED: { text: '已完成', color: 'success' },
  REFUND_REQUESTED: { text: '退款中', color: 'warning' },
  REFUNDED: { text: '已退款', color: 'error' },
  CANCELLED: { text: '已取消', color: 'default' },
};

const OrderList: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<string | undefined>();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await getOrders({ page, pageSize, keyword, status });
      setData(res.data.list);
      setTotal(res.data.total);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [page, pageSize, status]);

  const columns: ColumnsType<Order> = [
    { title: '订单号', dataIndex: 'orderNo', width: 180 },
    { title: '企业', dataIndex: ['enterprise', 'name'], width: 150, ellipsis: true },
    { title: '下单人', dataIndex: ['user', 'realName'], width: 100 },
    {
      title: '金额',
      dataIndex: 'totalAmount',
      width: 100,
      render: (v) => `¥${Number(v).toFixed(2)}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s) => {
        const item = statusMap[s];
        return <Tag color={item?.color}>{item?.text || s}</Tag>;
      },
    },
    {
      title: '下单时间',
      dataIndex: 'createdAt',
      width: 160,
      render: (v) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      width: 100,
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/orders/${record.id}`)}
        >
          详情
        </Button>
      ),
    },
  ];

  return (
    <div className="order-list-page">
      <Card bordered={false}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <Space wrap>
            <Input
              placeholder="搜索订单号/企业名"
              prefix={<SearchOutlined />}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={() => { setPage(1); fetchData(); }}
              style={{ width: 240 }}
              allowClear
            />
            <Select
              placeholder="订单状态"
              value={status}
              onChange={setStatus}
              allowClear
              style={{ width: 140 }}
              options={Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.text }))}
            />
            <Button type="primary" icon={<SearchOutlined />} onClick={() => { setPage(1); fetchData(); }}>
              搜索
            </Button>
          </Space>
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          pagination={{
            current: page, pageSize, total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      </Card>
    </div>
  );
};

export default OrderList;
