import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Tag } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import type { RechargeRecord } from '@/types';
import type { ColumnsType } from 'antd/es/table';
import './index.less';

const mockRecords: RechargeRecord[] = [
  {
    id: '1',
    amount: 5000,
    status: 'approved',
    paymentMethod: '银行转账',
    createdAt: '2024-03-15 14:30:00',
    processedAt: '2024-03-15 16:00:00',
    remark: '已到账',
  },
  {
    id: '2',
    amount: 10000,
    status: 'pending',
    paymentMethod: '银行转账',
    voucher: 'voucher-2.png',
    createdAt: '2024-03-16 09:20:00',
    remark: '等待财务确认',
  },
  {
    id: '3',
    amount: 2000,
    status: 'rejected',
    paymentMethod: '银行转账',
    createdAt: '2024-03-10 11:00:00',
    processedAt: '2024-03-10 15:30:00',
    remark: '凭证不清晰，请重新提交',
  },
  {
    id: '4',
    amount: 20000,
    status: 'approved',
    paymentMethod: '银行转账',
    createdAt: '2024-03-05 10:00:00',
    processedAt: '2024-03-05 14:00:00',
    remark: '已到账',
  },
];

const RechargeRecordsPage: React.FC = () => {
  const navigate = useNavigate();

  const columns: ColumnsType<RechargeRecord> = [
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
    },
    {
      title: '充值金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 140,
      render: (amount: number) => (
        <span className="amount-text">¥{amount.toLocaleString()}</span>
      ),
    },
    {
      title: '支付方式',
      dataIndex: 'paymentMethod',
      key: 'paymentMethod',
      width: 120,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const map: Record<string, { label: string; color: string }> = {
          pending: { label: '审核中', color: 'orange' },
          approved: { label: '已通过', color: 'green' },
          rejected: { label: '已拒绝', color: 'red' },
        };
        const item = map[status] || { label: status, color: 'default' };
        return <Tag color={item.color}>{item.label}</Tag>;
      },
    },
    {
      title: '处理时间',
      dataIndex: 'processedAt',
      key: 'processedAt',
      width: 180,
      render: (text: string) => text || '-',
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      render: (text: string) => text || '-',
    },
  ];

  return (
    <div className="recharge-records-page">
      <div className="records-header">
        <button className="back-btn" onClick={() => navigate('/account/fund')}>
          <ArrowLeftOutlined />
        </button>
        <h2 className="records-title">充值记录</h2>
      </div>

      <div className="records-content">
        <Table
          columns={columns}
          dataSource={mockRecords}
          rowKey="id"
          pagination={{ pageSize: 10, showTotal: (total) => `共 ${total} 条记录` }}
          className="records-table"
        />
      </div>
    </div>
  );
};

export default RechargeRecordsPage;
