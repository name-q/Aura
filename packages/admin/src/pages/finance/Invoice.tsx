import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Select, Tag, Card, message, Modal, Input, Upload } from 'antd';
import { CheckOutlined, CloseOutlined, UploadOutlined } from '@ant-design/icons';
import { getInvoiceList, auditInvoice, uploadInvoiceFile } from '@/services/finance';
import type { ColumnsType } from 'antd/es/table';
import type { UploadFile } from 'antd/es/upload';
import dayjs from 'dayjs';

const statusMap: Record<string, { text: string; color: string }> = {
  PENDING: { text: '待审核', color: 'processing' },
  APPROVED: { text: '已通过', color: 'success' },
  REJECTED: { text: '已拒绝', color: 'error' },
  ISSUED: { text: '已开具', color: 'cyan' },
};

const typeMap: Record<string, string> = {
  NORMAL: '普通发票',
  SPECIAL: '专用发票',
};

const InvoicePage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [status, setStatus] = useState<string | undefined>();
  const [auditModal, setAuditModal] = useState<{ visible: boolean; id: string; action: string }>({
    visible: false,
    id: '',
    action: '',
  });
  const [remark, setRemark] = useState('');
  const [uploadModal, setUploadModal] = useState<{ visible: boolean; id: string }>({
    visible: false,
    id: '',
  });
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await getInvoiceList({ page, pageSize, status });
      setData(res.data.list);
      setTotal(res.data.total);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [page, pageSize, status]);

  const handleAudit = async () => {
    try {
      await auditInvoice(auditModal.id, { action: auditModal.action as any, remark });
      message.success(auditModal.action === 'approve' ? '审核通过' : '已拒绝');
      setAuditModal({ visible: false, id: '', action: '' });
      setRemark('');
      fetchData();
    } catch (e: any) {
      message.error(e.message);
    }
  };

  const handleUpload = async () => {
    if (fileList.length === 0) {
      message.warning('请选择发票文件');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      fileList.forEach((file) => {
        if (file.originFileObj) {
          formData.append('file', file.originFileObj);
        }
      });
      await uploadInvoiceFile(uploadModal.id, formData);
      message.success('发票已开具');
      setUploadModal({ visible: false, id: '' });
      setFileList([]);
      fetchData();
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setUploading(false);
    }
  };

  const columns: ColumnsType<any> = [
    { title: '申请企业', dataIndex: ['enterprise', 'name'], ellipsis: true },
    {
      title: '金额',
      dataIndex: 'amount',
      width: 130,
      render: (v) => (
        <span style={{ fontWeight: 600, color: '#111' }}>¥{Number(v).toFixed(2)}</span>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      width: 110,
      render: (v) => typeMap[v] || v,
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
      width: 200,
      render: (_, record) => {
        if (record.status === 'PENDING') {
          return (
            <Space size="small">
              <Button
                type="link"
                size="small"
                icon={<CheckOutlined />}
                onClick={() => setAuditModal({ visible: true, id: record.id, action: 'approve' })}
              >
                通过
              </Button>
              <Button
                type="link"
                size="small"
                danger
                icon={<CloseOutlined />}
                onClick={() => setAuditModal({ visible: true, id: record.id, action: 'reject' })}
              >
                拒绝
              </Button>
            </Space>
          );
        }
        if (record.status === 'APPROVED') {
          return (
            <Button
              type="link"
              size="small"
              icon={<UploadOutlined />}
              onClick={() => setUploadModal({ visible: true, id: record.id })}
            >
              开具发票
            </Button>
          );
        }
        return null;
      },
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

      {/* 审核弹窗 */}
      <Modal
        title={auditModal.action === 'approve' ? '确认通过' : '确认拒绝'}
        open={auditModal.visible}
        onOk={handleAudit}
        onCancel={() => {
          setAuditModal({ visible: false, id: '', action: '' });
          setRemark('');
        }}
        okButtonProps={{ danger: auditModal.action === 'reject' }}
      >
        <Input.TextArea
          rows={3}
          placeholder="备注（可选）"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
        />
      </Modal>

      {/* 上传发票弹窗 */}
      <Modal
        title="开具发票"
        open={uploadModal.visible}
        onOk={handleUpload}
        onCancel={() => {
          setUploadModal({ visible: false, id: '' });
          setFileList([]);
        }}
        confirmLoading={uploading}
        okText="确认开具"
      >
        <Upload
          fileList={fileList}
          onChange={({ fileList: newFileList }) => setFileList(newFileList)}
          beforeUpload={() => false}
          maxCount={1}
          accept=".pdf,.jpg,.jpeg,.png"
        >
          <Button icon={<UploadOutlined />}>选择发票文件</Button>
        </Upload>
        <p style={{ marginTop: 8, color: '#999', fontSize: 12 }}>
          支持 PDF、JPG、PNG 格式
        </p>
      </Modal>
    </Card>
  );
};

export default InvoicePage;
