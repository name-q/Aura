import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, message } from 'antd';
import {
  ShoppingOutlined, OrderedListOutlined, TeamOutlined,
  ClockCircleOutlined, CalendarOutlined, WalletOutlined,
} from '@ant-design/icons';
import { getDashboardStats, getRecentOrders } from '@/services/dashboard';
import dayjs from 'dayjs';
import './index.less';

const statusMap: Record<string, { text: string; color: string }> = {
  PENDING_PAYMENT: { text: '待付款', color: 'default' },
  PENDING_SHIPMENT: { text: '待发货', color: 'processing' },
  SHIPPED: { text: '已发货', color: 'cyan' },
  COMPLETED: { text: '已完成', color: 'success' },
  REFUND_REQUESTED: { text: '退款中', color: 'warning' },
  REFUNDED: { text: '已退款', color: 'error' },
  CANCELLED: { text: '已取消', color: 'default' },
};

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<any>({});
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, ordersRes]: any[] = await Promise.all([
        getDashboardStats(),
        getRecentOrders(),
      ]);
      setStats(statsRes.data);
      setOrders(ordersRes.data);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: '在售商品', value: stats.productCount || 0, icon: <ShoppingOutlined />, color: '#111' },
    { title: '总订单数', value: stats.orderCount || 0, icon: <OrderedListOutlined />, color: '#1677ff' },
    { title: '企业客户', value: stats.enterpriseCount || 0, icon: <TeamOutlined />, color: '#52c41a' },
    { title: '待发货', value: stats.pendingOrders || 0, icon: <ClockCircleOutlined />, color: '#faad14' },
    { title: '今日订单', value: stats.todayOrders || 0, icon: <CalendarOutlined />, color: '#722ed1' },
    { title: '待审充值', value: stats.pendingRecharge || 0, icon: <WalletOutlined />, color: '#eb2f96' },
  ];

  const orderColumns = [
    { title: '订单号', dataIndex: 'orderNo', width: 180 },
    { title: '企业', dataIndex: ['enterprise', 'name'], ellipsis: true },
    { title: '金额', dataIndex: 'totalAmount', width: 100, render: (v: any) => `¥${Number(v).toFixed(2)}` },
    {
      title: '状态', dataIndex: 'status', width: 100,
      render: (s: string) => <Tag color={statusMap[s]?.color}>{statusMap[s]?.text || s}</Tag>,
    },
    { title: '时间', dataIndex: 'createdAt', width: 140, render: (v: string) => dayjs(v).format('MM-DD HH:mm') },
  ];

  return (
    <div className="dashboard-page">
      <Row gutter={[16, 16]}>
        {statCards.map((item) => (
          <Col xs={12} sm={8} md={4} key={item.title}>
            <Card bordered={false} className="stat-card">
              <Statistic
                title={item.title}
                value={item.value}
                prefix={React.cloneElement(item.icon as React.ReactElement, { style: { color: item.color } })}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Card title="最近订单" bordered={false} style={{ marginTop: 16 }}>
        <Table
          rowKey="id"
          columns={orderColumns}
          dataSource={orders}
          loading={loading}
          pagination={false}
          size="small"
        />
      </Card>
    </div>
  );
};

export default Dashboard;
