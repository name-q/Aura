import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Input, Select, Tag, Card, message, Modal, Form } from 'antd';
import { SearchOutlined, EyeOutlined, SendOutlined } from '@ant-design/icons';
import { getOrders, shipOrder, handleRefund, type Order } from '@/services/order';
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
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<string | undefined>();
  const [shipModal, setShipModal] = useState<{ visible: boolean; orderId: string }>({ visible: false, orderId: '' });
  const [detailModal, setDetailModal] = useState<{ visible: boolean; order: Order | null }>({ visible: false, order: null });
  const [shipForm] = Form.useForm();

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

  const handleShip = async () => {
    try {
      const values = await shipForm.validateFields();
      await shipOrder(shipModal.orderId, values);
      message.success('发货成功');
      setShipModal({ visible: false, orderId: '' });
      shipForm.resetFields();
      fetchData();
    } catch (e: any) {
      if (!e.errorFields) message.error(e.message);
    }
  };

  const handleRefundAction = async (orderId: string, action: 'approve' | 'reject') => {
    try {
      await handleRefund(orderId, { action });
      message.success(action === 'approve' ? '退款成功' : '已拒绝退款');
      fetchData();
    } catch (e: any) {
      message.error(e.message);
    }
  };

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
      width: 200,
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setDetailModal({ visible: true, order: record })}>
            详情
          </Button>
          {record.status === 'PENDING_SHIPMENT' && (
            <Button type="link" size="small" icon={<SendOutlined />} onClick={() => setShipModal({ visible: true, orderId: record.id })}>
              发货
            </Button>
          )}
          {record.status === 'REFUND_REQUESTED' && (
            <>
              <Button type="link" size="small" onClick={() => handleRefundAction(record.id, 'approve')}>
                同意退款
              </Button>
              <Button type="link" size="small" danger onClick={() => handleRefundAction(record.id, 'reject')}>
                拒绝
              </Button>
            </>
          )}
        </Space>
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

      {/* 发货弹窗 */}
      <Modal
        title="订单发货"
        open={shipModal.visible}
        onOk={handleShip}
        onCancel={() => { setShipModal({ visible: false, orderId: '' }); shipForm.resetFields(); }}
      >
        <Form form={shipForm} layout="vertical">
          <Form.Item name="company" label="快递公司" rules={[{ required: true, message: '请输入快递公司' }]}>
            <Input placeholder="如：顺丰速运" />
          </Form.Item>
          <Form.Item name="trackingNo" label="快递单号" rules={[{ required: true, message: '请输入快递单号' }]}>
            <Input placeholder="快递单号" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 详情弹窗 */}
      <Modal
        title={`订单详情 - ${detailModal.order?.orderNo || ''}`}
        open={detailModal.visible}
        onCancel={() => setDetailModal({ visible: false, order: null })}
        footer={null}
        width={640}
      >
        {detailModal.order && (
          <div>
            <p><strong>企业：</strong>{detailModal.order.enterprise.name}</p>
            <p><strong>下单人：</strong>{detailModal.order.user.realName}</p>
            <p><strong>金额：</strong>¥{Number(detailModal.order.totalAmount).toFixed(2)}</p>
            <p><strong>状态：</strong>{statusMap[detailModal.order.status]?.text}</p>
            <p><strong>下单时间：</strong>{dayjs(detailModal.order.createdAt).format('YYYY-MM-DD HH:mm:ss')}</p>
            {detailModal.order.shipment && (
              <p><strong>物流：</strong>{detailModal.order.shipment.company} - {detailModal.order.shipment.trackingNo}</p>
            )}
            {detailModal.order.remark && <p><strong>备注：</strong>{detailModal.order.remark}</p>}
            <Table
              rowKey="id"
              size="small"
              pagination={false}
              dataSource={detailModal.order.items}
              columns={[
                { title: '商品', dataIndex: 'productName' },
                { title: '规格', dataIndex: 'specsSnapshot', render: (v) => JSON.stringify(v) },
                { title: '单价', dataIndex: 'price', render: (v) => `¥${Number(v).toFixed(2)}` },
                { title: '数量', dataIndex: 'quantity' },
              ]}
            />
          </div>
        )}
      </Modal>
    </div>
  );
};

export default OrderList;
