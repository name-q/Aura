import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Space, Input, Select, Tag, Card, message, Tabs } from 'antd';
import { SearchOutlined, EyeOutlined, FileTextOutlined } from '@ant-design/icons';
import { getInvoices, type Invoice, type InvoiceListParams } from '@/services/invoice';
import { getEnterprises } from '@/services/enterprise';
import { useNavigate } from 'react-router-dom';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import './index.less';

const statusMap: Record<string, { text: string; color: string }> = {
  PENDING: { text: '待审核', color: 'processing' },
  APPROVED: { text: '已通过', color: 'success' },
  REJECTED: { text: '已拒绝', color: 'error' },
  ISSUED: { text: '已开具', color: 'cyan' },
};

const typeMap: Record<string, { text: string; color: string }> = {
  NORMAL: { text: '普通发票', color: 'default' },
  SPECIAL: { text: '专用发票', color: 'purple' },
};

const InvoiceList: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Invoice[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [status, setStatus] = useState<string | undefined>();
  const [type, setType] = useState<string | undefined>();
  const [enterpriseId, setEnterpriseId] = useState<string | undefined>();
  const [keyword, setKeyword] = useState('');
  const [enterprises, setEnterprises] = useState<{ id: string; name: string }[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: InvoiceListParams = { page, pageSize };
      if (status) params.status = status;
      if (type) params.type = type;
      if (enterpriseId) params.enterpriseId = enterpriseId;
      if (keyword) params.keyword = keyword;
      const res: any = await getInvoices(params);
      setData(res.data.list);
      setTotal(res.data.total);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, status, type, enterpriseId, keyword]);

  const fetchEnterprises = async () => {
    try {
      const res: any = await getEnterprises({ pageSize: 100 });
      setEnterprises(res.data.list || res.data || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchEnterprises();
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearch = () => {
    setPage(1);
    fetchData();
  };

  const handleTabChange = (key: string) => {
    setStatus(key === 'ALL' ? undefined : key);
    setPage(1);
  };

  const columns: ColumnsType<Invoice> = [
    {
      title: '发票信息',
      key: 'info',
      width: 280,
      render: (_, record) => (
        <div className="invoice-info-cell">
          <div className="invoice-title">{record.title}</div>
          <div className="invoice-tax-no">{record.taxNo}</div>
        </div>
      ),
    },
    {
      title: '申请企业',
      dataIndex: ['enterprise', 'name'],
      width: 160,
      ellipsis: true,
    },
    {
      title: '类型',
      dataIndex: 'type',
      width: 110,
      render: (v: string) => {
        const item = typeMap[v];
        return <Tag color={item?.color}>{item?.text || v}</Tag>;
      },
    },
    {
      title: '金额',
      dataIndex: 'amount',
      width: 130,
      render: (v: string) => (
        <span className="invoice-amount">¥{Number(v).toFixed(2)}</span>
      ),
    },
    {
      title: '税额',
      dataIndex: 'taxAmount',
      width: 110,
      render: (v: string | undefined) => v ? `¥${Number(v).toFixed(2)}` : '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s: string) => {
        const item = statusMap[s];
        return <Tag color={item?.color}>{item?.text || s}</Tag>;
      },
    },
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      width: 160,
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/invoices/${record.id}`)}
        >
          详情
        </Button>
      ),
    },
  ];

  const tabItems = [
    { key: 'ALL', label: '全部' },
    { key: 'PENDING', label: '待审核' },
    { key: 'APPROVED', label: '已通过' },
    { key: 'ISSUED', label: '已开具' },
    { key: 'REJECTED', label: '已拒绝' },
  ];

  return (
    <div className="invoice-list-page">
      <div className="page-header">
        <div className="page-header-left">
          <FileTextOutlined className="page-icon" />
          <div>
            <h2>发票管理</h2>
            <p>管理企业开票申请、审核与开具</p>
          </div>
        </div>
      </div>

      <Card bordered={false} className="invoice-card">
        <Tabs
          activeKey={status || 'ALL'}
          onChange={handleTabChange}
          items={tabItems}
          className="invoice-tabs"
        />

        <div className="filter-bar">
          <Space wrap>
            <Input
              placeholder="搜索发票抬头/税号/企业名"
              prefix={<SearchOutlined />}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={handleSearch}
              style={{ width: 260 }}
              allowClear
            />
            <Select
              placeholder="发票类型"
              value={type}
              onChange={setType}
              allowClear
              style={{ width: 130 }}
              options={Object.entries(typeMap).map(([k, v]) => ({ value: k, label: v.text }))}
            />
            <Select
              placeholder="选择企业"
              value={enterpriseId}
              onChange={setEnterpriseId}
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 180 }}
              options={enterprises.map((e) => ({ value: e.id, label: e.name }))}
            />
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
              搜索
            </Button>
          </Space>
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          scroll={{ x: 1100 }}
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

export default InvoiceList;
