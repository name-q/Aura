import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Table, Tag, DatePicker, Select } from 'antd';
import { WalletOutlined, PlusOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import type { Transaction } from '@/types';
import type { ColumnsType } from 'antd/es/table';
import './index.less';

const mockTransactions: Transaction[] = [
  {
    id: '1',
    type: 'recharge',
    amount: 5000,
    balance: 12580,
    description: '余额充值',
    status: 'success',
    createdAt: '2024-03-15 14:30:00',
    orderNo: 'RC20240315001',
  },
  {
    id: '2',
    type: 'payment',
    amount: -2599,
    balance: 7580,
    description: '订单支付 - ORD20240314002',
    status: 'success',
    createdAt: '2024-03-14 10:20:00',
    orderNo: 'ORD20240314002',
  },
  {
    id: '3',
    type: 'refund',
    amount: 899,
    balance: 10179,
    description: '退款 - ORD20240312001',
    status: 'success',
    createdAt: '2024-03-13 16:45:00',
    orderNo: 'ORD20240312001',
  },
  {
    id: '4',
    type: 'payment',
    amount: -1299,
    balance: 9280,
    description: '订单支付 - ORD20240312003',
    status: 'success',
    createdAt: '2024-03-12 09:15:00',
    orderNo: 'ORD20240312003',
  },
  {
    id: '5',
    type: 'recharge',
    amount: 10000,
    balance: 10579,
    description: '余额充值',
    status: 'success',
    createdAt: '2024-03-10 11:00:00',
    orderNo: 'RC20240310001',
  },
];

const FundPage: React.FC = () => {
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const columns: ColumnsType<Transaction> = [
    {
      title: '交易时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
    },
    {
      title: '交易类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type: string) => {
        const map: Record<string, { label: string; color: string }> = {
          recharge: { label: '充值', color: 'green' },
          payment: { label: '支付', color: 'default' },
          refund: { label: '退款', color: 'blue' },
          withdraw: { label: '提现', color: 'orange' },
        };
        const item = map[type] || { label: type, color: 'default' };
        return <Tag color={item.color}>{item.label}</Tag>;
      },
    },
    {
      title: '交易说明',
      dataIndex: 'description',
      key: 'description',
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 140,
      align: 'right',
      render: (amount: number) => (
        <span className={`amount ${amount > 0 ? 'income' : 'expense'}`}>
          {amount > 0 ? <ArrowDownOutlined /> : <ArrowUpOutlined />}
          {amount > 0 ? '+' : ''}{amount.toFixed(2)}
        </span>
      ),
    },
    {
      title: '余额',
      dataIndex: 'balance',
      key: 'balance',
      width: 140,
      align: 'right',
      render: (balance: number) => `¥${balance.toFixed(2)}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const map: Record<string, { label: string; color: string }> = {
          success: { label: '成功', color: 'green' },
          pending: { label: '处理中', color: 'orange' },
          failed: { label: '失败', color: 'red' },
        };
        const item = map[status] || { label: status, color: 'default' };
        return <Tag color={item.color}>{item.label}</Tag>;
      },
    },
  ];

  const filteredData = typeFilter === 'all'
    ? mockTransactions
    : mockTransactions.filter((t) => t.type === typeFilter);

  return (
    <div className="fund-page">
      {/* Balance Card */}
      <div className="fund-balance-card">
        <div className="balance-left">
          <div className="balance-icon">
            <WalletOutlined />
          </div>
          <div className="balance-info">
            <span className="balance-label">账户余额</span>
            <span className="balance-value">¥12,580.00</span>
          </div>
        </div>
        <div className="balance-actions">
          <Link to="/account/recharge" className="recharge-btn">
            <PlusOutlined /> 充值
          </Link>
          <Link to="/account/recharge-records" className="records-link">
            充值记录
          </Link>
        </div>
      </div>

      {/* Transaction List */}
      <div className="fund-transactions">
        <div className="transactions-header">
          <h3 className="transactions-title">交易流水</h3>
          <div className="transactions-filters">
            <Select
              value={typeFilter}
              onChange={setTypeFilter}
              style={{ width: 120 }}
              options={[
                { value: 'all', label: '全部类型' },
                { value: 'recharge', label: '充值' },
                { value: 'payment', label: '支付' },
                { value: 'refund', label: '退款' },
              ]}
            />
            <DatePicker.RangePicker style={{ width: 240 }} placeholder={['开始日期', '结束日期']} />
          </div>
        </div>
        <Table
          columns={columns}
          dataSource={filteredData}
          rowKey="id"
          pagination={{ pageSize: 10, showTotal: (total) => `共 ${total} 条记录` }}
          className="transactions-table"
        />
      </div>
    </div>
  );
};

export default FundPage;
