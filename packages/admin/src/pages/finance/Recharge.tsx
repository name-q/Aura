import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Select, Tag, Card, message, Modal, Input, Image } from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { getRechargeList, auditRecharge } from '@/services/finance';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';

const statusMap: Record<string, { text: string; color: string }> = {
  PENDING: { text: '待审核', color: 'processing' },
  APPROVED: { text: '已通过', color: 'success' },
  REJECTED: { text: '已拒绝', color: 'error' },
};

const RechargePage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [status, setStatus] = useState<string | undefined>();
  const [auditModal, setAuditModal] = useState<{ visible: boolean; id: string; action: string }>({ visible: false, id: '', action: '' });
  const [remark, setRemark] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await getRechargeList({ page, pageSize, status });
      setData(res.data.list);
      setTotal(res.data.total);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [page, pageSize, status]);

  const handleAudit = async () => {
    try {
      await auditRecharge(auditModal.id, { action: auditModal.action as any, remark });
      message.success(auditModal.action === 'approve' ? '审核通过' : '已拒绝');
      setAuditModal({ visible: false, id: '', action: '' });
      setRemark('');
      fetchData();
    } catch (e: any) {
      message.error(e.message);
    }
  };

  const columns: ColumnsType<any> = [
    { title: '企业', dataIndex: ['enterprise', 'name'], ellipsis: true },
    {
      title: '充值金额',
      dataIndex: 'amount',
      width: 120,
      render: (v) => <span style={{ fontWeight: 600, color: '#52c41a' }}>¥{Number(v).toFixed(2)}</span>,
    },
    {
      title: '当前余额',
      dataIndex: ['enterprise', 'balance'],
      width: 120,
      render: (v) => `¥${Number(v).toFixed(2)}`,
    },
    {
      title: '凭证',
      dataIndex: 'proofImage',
      width: 80,
      render: (v) => v ? <Image src={v} width={40} height={40} style={{ objectFit: 'cover' }} /> : '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s) => <Tag color={statusMap[s]?.color}>{statusMap[s]?.text || s}</Tag>,
    },
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      width: 160,
      render: (v) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
    { title: '备注', dataIndex: 'remark', ellipsis: true },
    {
      title: '操作',
      width: 160,
      render: (_, record) => record.status === 'PENDING' ? (
        <Space size="small">
          <Button type="link" size="small" icon={<CheckOutlined />} onClick={() => setAuditModal({ visible: true, id: record.id, action: 'approve' })}>
            通过
          </Button>
          <Button type="link" size="small" danger icon={<CloseOutlined />} onClick={() => setAuditModal({ visible: true, id: record.id, action: 'reject' })}>
            拒绝
          </Button>
        </Space>
      ) : null,
    },
  ];

  return (
    <Card bordered={false}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Select
          placeholder="状态筛选"
          value={status}
          onChange={setStatus}
          allowClear
          style={{ width: 140 }}
          options={Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.text }))}
        />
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

      <Modal
        title={auditModal.action === 'approve' ? '确认通过' : '确认拒绝'}
        open={auditModal.visible}
        onOk={handleAudit}
        onCancel={() => { setAuditModal({ visible: false, id: '', action: '' }); setRemark(''); }}
        okButtonProps={{ danger: auditModal.action === 'reject' }}
      >
        <Input.TextArea
          rows={3}
          placeholder="备注（可选）"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
        />
      </Modal>
    </Card>
  );
};

export default RechargePage;
