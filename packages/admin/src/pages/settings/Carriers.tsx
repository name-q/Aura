import React, { useState, useEffect } from 'react';
import {
  Card, Table, Button, Space, Modal, Form, Input, Switch, message, Tag, Popconfirm,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import {
  getShippingCarriers,
  createShippingCarrier,
  updateShippingCarrier,
  deleteShippingCarrier,
  ShippingCarrier,
  ShippingCarrierPayload,
} from '@/services/shippingCarrier';

const CarriersPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState<ShippingCarrier[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const fetchList = async () => {
    setLoading(true);
    try {
      const res: any = await getShippingCarriers({ page, pageSize });
      setList(res.data?.list || []);
      setTotal(res.data?.total || 0);
    } catch (e: any) {
      message.error(e.message || '获取列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, [page, pageSize]);

  const handleAdd = () => {
    setEditingId(null);
    form.resetFields();
    form.setFieldsValue({ enabled: true });
    setModalOpen(true);
  };

  const handleEdit = (record: ShippingCarrier) => {
    setEditingId(record.id);
    form.setFieldsValue({
      name: record.name,
      trackingUrl: record.trackingUrl || '',
      enabled: record.enabled,
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteShippingCarrier(id);
      message.success('删除成功');
      fetchList();
    } catch (e: any) {
      message.error(e.message || '删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload: ShippingCarrierPayload = {
        name: values.name,
        trackingUrl: values.trackingUrl || undefined,
        enabled: values.enabled,
      };
      if (editingId) {
        await updateShippingCarrier(editingId, payload);
        message.success('更新成功');
      } else {
        await createShippingCarrier(payload);
        message.success('创建成功');
      }
      setModalOpen(false);
      fetchList();
    } catch (e: any) {
      if (!e.errorFields) message.error(e.message || '操作失败');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: '快递公司名称',
      dataIndex: 'name',
      key: 'name',
      width: '20%',
    },
    {
      title: '查询链接模板',
      dataIndex: 'trackingUrl',
      key: 'trackingUrl',
      width: '45%',
      render: (url: string | null) => {
        if (!url) return <span style={{ color: '#999' }}>未设置</span>;
        // Highlight {orderId} placeholder
        const parts = url.split('{orderId}');
        if (parts.length === 1) return <span style={{ fontSize: 13, color: '#666', wordBreak: 'break-all' }}>{url}</span>;
        return (
          <span style={{ fontSize: 13, color: '#666', wordBreak: 'break-all' }}>
            {parts[0]}
            <code style={{ background: '#f0f0f0', padding: '1px 4px', borderRadius: 3, color: '#111', fontFamily: 'monospace' }}>
              {'{orderId}'}
            </code>
            {parts[1]}
          </span>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'enabled',
      key: 'enabled',
      width: '15%',
      render: (enabled: boolean) => (
        <Tag color={enabled ? 'success' : 'default'}>{enabled ? '启用' : '禁用'}</Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: '20%',
      render: (_: any, record: ShippingCarrier) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确定删除该物流公司？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>物流管理</h2>
          <p style={{ margin: '4px 0 0', color: '#666', fontSize: 13 }}>管理系统中的快递公司，用于发货时选择</p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增快递公司
        </Button>
      </div>

      <Card bodyStyle={{ padding: 0 }}>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={list}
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

      <Modal
        title={editingId ? '编辑快递公司' : '新增快递公司'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="name"
            label="快递公司名称"
            rules={[{ required: true, message: '请输入快递公司名称' }]}
          >
            <Input placeholder="如：顺丰速运" />
          </Form.Item>
          <Form.Item
            name="trackingUrl"
            label="查询链接模板"
            extra="使用 {orderId} 作为运单号占位符，如：https://www.sf-express.com/waybill/{orderId}"
          >
            <Input placeholder="https://example.com/track?no={orderId}" />
          </Form.Item>
          <Form.Item name="enabled" label="启用状态" valuePropName="checked">
            <Switch checkedChildren="启用" unCheckedChildren="禁用" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default CarriersPage;
