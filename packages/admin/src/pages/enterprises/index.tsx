import React, { useState, useEffect } from 'react';
import {
  Table, Button, Space, Input, Select, Tag, Card, message, Modal, Form, Popconfirm, Image,
} from 'antd';
import { SearchOutlined, PlusOutlined, CheckOutlined, CloseOutlined, DeleteOutlined } from '@ant-design/icons';
import { getEnterprises, createEnterprise, updateEnterprise, auditEnterprise, type Enterprise } from '@/services/enterprise';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';

const statusMap: Record<string, { text: string; color: string }> = {
  PENDING: { text: '待审核', color: 'processing' },
  APPROVED: { text: '已通过', color: 'success' },
  REJECTED: { text: '已拒绝', color: 'error' },
  DISABLED: { text: '已禁用', color: 'default' },
};

const EnterpriseList: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Enterprise[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<string | undefined>();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingRecord, setEditingRecord] = useState<Enterprise | null>(null);
  const [form] = Form.useForm();

  // License preview modal
  const [licensePreview, setLicensePreview] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await getEnterprises({ page, pageSize, keyword, status });
      setData(res.data.list);
      setTotal(res.data.total);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [page, pageSize, status]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingId) {
        await updateEnterprise(editingId, values);
        message.success('更新成功');
      } else {
        await createEnterprise(values);
        message.success('创建成功');
      }
      setModalVisible(false);
      form.resetFields();
      setEditingId(null);
      setEditingRecord(null);
      fetchData();
    } catch (e: any) {
      if (!e.errorFields) message.error(e.message);
    }
  };

  const handleAudit = async (id: string, action: 'approve' | 'reject') => {
    try {
      await auditEnterprise(id, action);
      message.success(action === 'approve' ? '审核通过' : '已拒绝');
      fetchData();
    } catch (e: any) {
      message.error(e.message);
    }
  };

  const handleDeleteLicense = async () => {
    if (!editingId) return;
    try {
      await updateEnterprise(editingId, { licenseImage: null });
      message.success('资质图片已删除');
      setEditingRecord((prev) => prev ? { ...prev, licenseImage: undefined } : null);
      fetchData();
    } catch (e: any) {
      message.error(e.message || '删除失败');
    }
  };

  const openEdit = (record: Enterprise) => {
    setEditingId(record.id);
    setEditingRecord(record);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const columns: ColumnsType<Enterprise> = [
    { title: '企业名称', dataIndex: 'name', width: 160, ellipsis: true },
    { title: '联系人', dataIndex: 'contact', width: 100 },
    { title: '电话', dataIndex: 'phone', width: 130 },
    {
      title: '营业执照',
      dataIndex: 'licenseImage',
      width: 140,
      render: (url: string) => {
        if (!url) return <span style={{ color: '#999' }}>-</span>;
        return (
          <img
            src={url}
            alt="营业执照"
            style={{
              width: 56,
              height: 56,
              objectFit: 'cover',
              borderRadius: 4,
              cursor: 'pointer',
              border: '1px solid #f0f0f0',
            }}
            onClick={() => setLicensePreview(url)}
          />
        );
      },
    },
    {
      title: '余额',
      dataIndex: 'balance',
      width: 120,
      render: (v) => `¥${Number(v).toFixed(2)}`,
    },
    {
      title: '用户数',
      dataIndex: ['_count', 'users'],
      width: 80,
    },
    {
      title: '订单数',
      dataIndex: ['_count', 'orders'],
      width: 80,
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
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 120,
      render: (v) => dayjs(v).format('YYYY-MM-DD'),
    },
    {
      title: '操作',
      width: 200,
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" onClick={() => openEdit(record)}>编辑</Button>
          {record.status === 'PENDING' && (
            <>
              <Button type="link" size="small" icon={<CheckOutlined />} onClick={() => handleAudit(record.id, 'approve')}>
                通过
              </Button>
              <Button type="link" size="small" danger icon={<CloseOutlined />} onClick={() => handleAudit(record.id, 'reject')}>
                拒绝
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card bordered={false}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <Space wrap>
            <Input
              placeholder="搜索企业名/联系人"
              prefix={<SearchOutlined />}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={() => { setPage(1); fetchData(); }}
              style={{ width: 240 }}
              allowClear
            />
            <Select
              placeholder="状态"
              value={status}
              onChange={setStatus}
              allowClear
              style={{ width: 120 }}
              options={Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.text }))}
            />
            <Button type="primary" icon={<SearchOutlined />} onClick={() => { setPage(1); fetchData(); }}>搜索</Button>
          </Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); setEditingRecord(null); form.resetFields(); setModalVisible(true); }}>
            新增企业
          </Button>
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
          scroll={{ x: 1100 }}
        />
      </Card>

      {/* License Preview Modal */}
      <Modal
        title="营业执照"
        open={!!licensePreview}
        footer={null}
        onCancel={() => setLicensePreview(null)}
        width={640}
        centered
      >
        {licensePreview && (
          <div style={{ textAlign: 'center' }}>
            <img
              src={licensePreview}
              alt="营业执照大图"
              style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
            />
          </div>
        )}
      </Modal>

      {/* Edit/Create Modal */}
      <Modal
        title={editingId ? '编辑企业' : '新增企业'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => { setModalVisible(false); form.resetFields(); setEditingId(null); setEditingRecord(null); }}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="企业名称" rules={[{ required: true, message: '请输入企业名称' }]}>
            <Input placeholder="企业全称" />
          </Form.Item>
          <Form.Item name="licenseNo" label="营业执照号">
            <Input placeholder="统一社会信用代码" />
          </Form.Item>
          <Form.Item name="contact" label="联系人">
            <Input placeholder="联系人姓名" />
          </Form.Item>
          <Form.Item name="phone" label="联系电话">
            <Input placeholder="手机号" />
          </Form.Item>
          <Form.Item name="address" label="地址">
            <Input.TextArea rows={2} placeholder="企业地址" />
          </Form.Item>

          {/* License Image Section - only in edit mode */}
          {editingId && (
            <Form.Item label="资质图片">
              {editingRecord?.licenseImage ? (
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <Image
                    src={editingRecord.licenseImage}
                    alt="营业执照"
                    width={200}
                    style={{ borderRadius: 8, border: '1px solid #f0f0f0' }}
                  />
                  <Popconfirm
                    title="确认删除"
                    description="删除后企业将没有资质图片，确定要删除吗？"
                    onConfirm={handleDeleteLicense}
                    okText="确认删除"
                    cancelText="取消"
                    okButtonProps={{ danger: true }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: 6,
                        right: 6,
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: 'rgba(0, 0, 0, 0.55)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'background 0.2s',
                      }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(255, 77, 79, 0.85)'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(0, 0, 0, 0.55)'; }}
                    >
                      <DeleteOutlined style={{ color: '#fff', fontSize: 14 }} />
                    </div>
                  </Popconfirm>
                </div>
              ) : (
                <span style={{ color: '#999' }}>暂无资质图片</span>
              )}
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
};

export default EnterpriseList;
