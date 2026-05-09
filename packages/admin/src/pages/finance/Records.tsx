import React, { useState, useEffect } from 'react';
import { Table, Select, Tag, Card, message, Space } from 'antd';
import { getBalanceRecords } from '@/services/finance';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';

const typeMap: Record<string, { text: string; color: string }> = {
  RECHARGE: { text: '充值', color: 'success' },
  CONSUME: { text: '消费', color: 'processing' },
  REFUND: { text: '退款', color: 'warning' },
};

const RecordsPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [type, setType] = useState<string | undefined>();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await getBalanceRecords({ page, pageSize, type });
      setData(res.data.list);
      setTotal(res.data.total);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [page, pageSize, type]);

  const columns: ColumnsType<any> = [
    { title: '企业', dataIndex: ['enterprise', 'name'], ellipsis: true },
    {
      title: '类型',
      dataIndex: 'type',
      width: 80,
      render: (t) => <Tag color={typeMap[t]?.color}>{typeMap[t]?.text || t}</Tag>,
    },
    {
      title: '金额',
      dataIndex: 'amount',
      width: 120,
      render: (v, record) => {
        const isPositive = record.type !== 'CONSUME';
        return <span style={{ color: isPositive ? '#52c41a' : '#ff4d4f', fontWeight: 600 }}>
          {isPositive ? '+' : '-'}¥{Number(v).toFixed(2)}
        </span>;
      },
    },
    {
      title: '余额',
      dataIndex: 'balanceAfter',
      width: 120,
      render: (v) => `¥${Number(v).toFixed(2)}`,
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true },
    {
      title: '时间',
      dataIndex: 'createdAt',
      width: 160,
      render: (v) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
  ];

  return (
    <Card bordered={false}>
      <div style={{ marginBottom: 16 }}>
        <Space>
          <Select
            placeholder="类型筛选"
            value={type}
            onChange={setType}
            allowClear
            style={{ width: 120 }}
            options={Object.entries(typeMap).map(([k, v]) => ({ value: k, label: v.text }))}
          />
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
  );
};

export default RecordsPage;
