import React, { useState, useEffect } from 'react';
import {
  Card, Button, Space, Tag, Descriptions, Table, message, Modal, Input,
  Upload, Spin, Divider, Popconfirm,
} from 'antd';
import {
  ArrowLeftOutlined, CheckOutlined, CloseOutlined, UploadOutlined,
  DeleteOutlined, FileTextOutlined, EditOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import {
  getInvoiceDetail, auditInvoice, uploadInvoiceFile, deleteInvoiceFile, updateInvoice,
  type Invoice, type InvoiceFile,
} from '@/services/invoice';
import { uploadImage } from '@/services/product';
import InvoiceTimeline from '@/components/InvoiceTimeline';
import { usePermission } from '@/hooks/usePermission';
import type { ColumnsType } from 'antd/es/table';
import type { UploadProps } from 'antd/es/upload';
import dayjs from 'dayjs';
import './Detail.less';

const statusMap: Record<string, { text: string; color: string }> = {
  PENDING: { text: '待审核', color: 'processing' },
  APPROVED: { text: '已通过', color: 'success' },
  REJECTED: { text: '已拒绝', color: 'error' },
  ISSUED: { text: '已开具', color: 'cyan' },
};

const typeMap: Record<string, string> = {
  NORMAL: '增值税普通发票',
  SPECIAL: '增值税专用发票',
};

const InvoiceDetail: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [auditModal, setAuditModal] = useState<{ visible: boolean; action: string }>({
    visible: false,
    action: '',
  });
  const [remark, setRemark] = useState('');
  const [auditLoading, setAuditLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Invoice>>({});
  const { hasPermission } = usePermission();
  const canAudit = hasPermission('invoice:audit');
  const canEdit = hasPermission('invoice:edit');
  const canUpload = hasPermission('invoice:upload');

  const fetchDetail = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res: any = await getInvoiceDetail(id);
      setInvoice(res.data);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const handleAudit = async () => {
    if (!id) return;
    setAuditLoading(true);
    try {
      await auditInvoice(id, { action: auditModal.action as 'approve' | 'reject', remark });
      message.success(auditModal.action === 'approve' ? '审核通过' : '已拒绝');
      setAuditModal({ visible: false, action: '' });
      setRemark('');
      fetchDetail();
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setAuditLoading(false);
    }
  };

  const handleUpload: UploadProps['customRequest'] = async (options) => {
    if (!id) return;
    const { file, onSuccess, onError } = options;
    setUploadLoading(true);
    try {
      const uploadRes: any = await uploadImage(file as File);
      const fileUrl = uploadRes.data?.url || uploadRes.data;
      const fileName = (file as File).name;
      await uploadInvoiceFile(id, { fileUrl, fileName });
      message.success('文件上传成功');
      onSuccess?.(uploadRes.data);
      fetchDetail();
    } catch (e: any) {
      message.error(e.message);
      onError?.(e);
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!id) return;
    try {
      await deleteInvoiceFile(id, fileId);
      message.success('文件已删除');
      fetchDetail();
    } catch (e: any) {
      message.error(e.message);
    }
  };

  const handleEdit = async () => {
    if (!id) return;
    try {
      await updateInvoice(id, editForm);
      message.success('信息已更新');
      setEditModal(false);
      fetchDetail();
    } catch (e: any) {
      message.error(e.message);
    }
  };

  if (loading) {
    return (
      <div className="invoice-detail-loading">
        <Spin size="large" />
      </div>
    );
  }

  if (!invoice) {
    return <div>发票不存在</div>;
  }

  const orderColumns: ColumnsType<any> = [
    { title: '商品名称', dataIndex: 'productName', ellipsis: true },
    {
      title: '规格',
      dataIndex: 'specs',
      width: 120,
      render: (v: Record<string, string> | undefined) =>
        v ? Object.values(v).join('/') : '-',
    },
    { title: '数量', dataIndex: 'quantity', width: 80 },
    {
      title: '单价',
      dataIndex: 'price',
      width: 100,
      render: (v: string) => `¥${Number(v).toFixed(2)}`,
    },
    {
      title: '税率',
      dataIndex: 'taxRate',
      width: 80,
      render: (v: number) => `${v}%`,
    },
    {
      title: '税额',
      dataIndex: 'taxAmount',
      width: 100,
      render: (v: string) => `¥${Number(v).toFixed(2)}`,
    },
  ];

  // 展开所有订单的商品明细
  const allItems = (invoice.invoiceOrders || []).flatMap((order) =>
    (order.itemsSnapshot || []).map((item, idx) => ({
      ...item,
      key: `${order.id}-${idx}`,
      orderNo: order.orderNo,
    }))
  );

  const fileColumns: ColumnsType<InvoiceFile> = [
    { title: '文件名', dataIndex: 'fileName', ellipsis: true },
    {
      title: '上传时间',
      dataIndex: 'uploadedAt',
      width: 160,
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      width: 120,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" href={record.fileUrl} target="_blank">
            查看
          </Button>
          {canUpload && (
            <Popconfirm title="确认删除此文件？" onConfirm={() => handleDeleteFile(record.id)}>
              <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="invoice-detail-page">
      {/* 页头 */}
      <div className="detail-header">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/invoices')}>
            返回
          </Button>
          <h2>发票详情</h2>
          <Tag color={statusMap[invoice.status]?.color}>
            {statusMap[invoice.status]?.text}
          </Tag>
        </Space>
        <Space>
          {canAudit && invoice.status === 'PENDING' && (
            <>
              <Button
                type="primary"
                icon={<CheckOutlined />}
                onClick={() => setAuditModal({ visible: true, action: 'approve' })}
              >
                通过
              </Button>
              <Button
                danger
                icon={<CloseOutlined />}
                onClick={() => setAuditModal({ visible: true, action: 'reject' })}
              >
                拒绝
              </Button>
            </>
          )}
          {canEdit && (
            <Button
              icon={<EditOutlined />}
              onClick={() => {
                setEditForm({
                  title: invoice.title,
                  taxNo: invoice.taxNo,
                  remark: invoice.remark,
                  bankName: invoice.bankName,
                  bankAccount: invoice.bankAccount,
                  companyAddr: invoice.companyAddr,
                  companyPhone: invoice.companyPhone,
                });
                setEditModal(true);
              }}
            >
              编辑信息
            </Button>
          )}
        </Space>
      </div>

      <div className="detail-content">
        {/* 左侧主内容 */}
        <div className="detail-main">
          {/* 基本信息卡片 */}
          <Card title="发票信息" bordered={false} className="info-card">
            <Descriptions column={2} size="small">
              <Descriptions.Item label="发票抬头">{invoice.title}</Descriptions.Item>
              <Descriptions.Item label="税号">{invoice.taxNo}</Descriptions.Item>
              <Descriptions.Item label="发票类型">{typeMap[invoice.type]}</Descriptions.Item>
              <Descriptions.Item label="申请企业">{invoice.enterprise?.name}</Descriptions.Item>
              <Descriptions.Item label="金额">
                <span className="amount-value">¥{Number(invoice.amount).toFixed(2)}</span>
              </Descriptions.Item>
              <Descriptions.Item label="税额">
                {invoice.taxAmount ? `¥${Number(invoice.taxAmount).toFixed(2)}` : '-'}
              </Descriptions.Item>
              {invoice.type === 'SPECIAL' && (
                <>
                  <Descriptions.Item label="开户银行">{invoice.bankName || '-'}</Descriptions.Item>
                  <Descriptions.Item label="银行账号">{invoice.bankAccount || '-'}</Descriptions.Item>
                  <Descriptions.Item label="公司地址">{invoice.companyAddr || '-'}</Descriptions.Item>
                  <Descriptions.Item label="公司电话">{invoice.companyPhone || '-'}</Descriptions.Item>
                </>
              )}
              <Descriptions.Item label="申请时间">
                {dayjs(invoice.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="备注">{invoice.remark || '-'}</Descriptions.Item>
              {invoice.userRemark && (
                <Descriptions.Item label="用户备注" span={2}>{invoice.userRemark}</Descriptions.Item>
              )}
            </Descriptions>
          </Card>

          {/* 订单明细 */}
          <Card title="订单明细" bordered={false} className="info-card" style={{ marginTop: 16 }}>
            {(invoice.invoiceOrders || []).length > 0 ? (
              <>
                <div className="order-summary">
                  {(invoice.invoiceOrders || []).map((order) => (
                    <Tag key={order.id} style={{ marginBottom: 4 }}>
                      订单 {order.orderNo} - ¥{Number(order.amount).toFixed(2)}
                    </Tag>
                  ))}
                </div>
                <Table
                  rowKey="key"
                  columns={orderColumns}
                  dataSource={allItems}
                  pagination={false}
                  size="small"
                  style={{ marginTop: 12 }}
                  summary={() => (
                    <Table.Summary.Row>
                      <Table.Summary.Cell index={0} colSpan={4}>
                        <strong>合计</strong>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={4} />
                      <Table.Summary.Cell index={5}>
                        <strong>
                          ¥{invoice.taxAmount ? Number(invoice.taxAmount).toFixed(2) : '0.00'}
                        </strong>
                      </Table.Summary.Cell>
                    </Table.Summary.Row>
                  )}
                />
              </>
            ) : (
              <div style={{ color: '#999' }}>暂无订单明细</div>
            )}
          </Card>

          {/* 发票文件 */}
          <Card
            title="发票文件"
            bordered={false}
            className="info-card"
            style={{ marginTop: 16 }}
            extra={
              canUpload && (invoice.status === 'APPROVED' || invoice.status === 'ISSUED') && (
                <Upload
                  customRequest={handleUpload}
                  showUploadList={false}
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                >
                  <Button icon={<UploadOutlined />} loading={uploadLoading} size="small">
                    上传文件
                  </Button>
                </Upload>
              )
            }
          >
            {(invoice.files || []).length > 0 ? (
              <Table
                rowKey="id"
                columns={fileColumns}
                dataSource={invoice.files}
                pagination={false}
                size="small"
              />
            ) : (
              <div style={{ color: '#999', fontSize: 13 }}>
                <FileTextOutlined style={{ marginRight: 8 }} />
                暂无发票文件
              </div>
            )}
          </Card>
        </div>

        {/* 右侧时间线 */}
        <div className="detail-sidebar">
          <Card title="操作轨迹" bordered={false} className="timeline-card">
            <InvoiceTimeline logs={invoice.logs || []} />
          </Card>
        </div>
      </div>

      {/* 审核弹窗 */}
      <Modal
        title={auditModal.action === 'approve' ? '确认审核通过' : '确认拒绝'}
        open={auditModal.visible}
        onOk={handleAudit}
        onCancel={() => {
          setAuditModal({ visible: false, action: '' });
          setRemark('');
        }}
        confirmLoading={auditLoading}
        okButtonProps={{ danger: auditModal.action === 'reject' }}
        okText={auditModal.action === 'approve' ? '确认通过' : '确认拒绝'}
      >
        <p style={{ marginBottom: 12, color: '#666' }}>
          {auditModal.action === 'approve'
            ? '确认通过该发票申请？通过后可上传发票文件进行开具。'
            : '确认拒绝该发票申请？请填写拒绝原因。'}
        </p>
        <Input.TextArea
          rows={3}
          placeholder={auditModal.action === 'approve' ? '备注（可选）' : '请输入拒绝原因'}
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
        />
      </Modal>

      {/* 编辑信息弹窗 */}
      <Modal
        title="编辑发票信息"
        open={editModal}
        onOk={handleEdit}
        onCancel={() => setEditModal(false)}
        width={560}
      >
        <Divider style={{ margin: '12px 0' }} />
        <div className="edit-form">
          <div className="edit-form-item">
            <label>发票抬头</label>
            <Input
              value={editForm.title}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
            />
          </div>
          <div className="edit-form-item">
            <label>税号</label>
            <Input
              value={editForm.taxNo}
              onChange={(e) => setEditForm({ ...editForm, taxNo: e.target.value })}
            />
          </div>
          <div className="edit-form-item">
            <label>开户银行</label>
            <Input
              value={editForm.bankName}
              onChange={(e) => setEditForm({ ...editForm, bankName: e.target.value })}
              placeholder="专票必填"
            />
          </div>
          <div className="edit-form-item">
            <label>银行账号</label>
            <Input
              value={editForm.bankAccount}
              onChange={(e) => setEditForm({ ...editForm, bankAccount: e.target.value })}
              placeholder="专票必填"
            />
          </div>
          <div className="edit-form-item">
            <label>公司地址</label>
            <Input
              value={editForm.companyAddr}
              onChange={(e) => setEditForm({ ...editForm, companyAddr: e.target.value })}
            />
          </div>
          <div className="edit-form-item">
            <label>公司电话</label>
            <Input
              value={editForm.companyPhone}
              onChange={(e) => setEditForm({ ...editForm, companyPhone: e.target.value })}
            />
          </div>
          <div className="edit-form-item">
            <label>备注</label>
            <Input.TextArea
              rows={2}
              value={editForm.remark}
              onChange={(e) => setEditForm({ ...editForm, remark: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default InvoiceDetail;
