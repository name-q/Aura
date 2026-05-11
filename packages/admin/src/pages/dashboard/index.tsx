import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, message, Button, Space } from 'antd';
import {
  ShoppingOutlined, OrderedListOutlined, TeamOutlined,
  ClockCircleOutlined, CalendarOutlined, WalletOutlined,
  DollarOutlined, UserOutlined, RiseOutlined,
  ShoppingCartOutlined, SettingOutlined, PlusOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { getDashboardStats, getRecentOrders, getOrderTrend } from '@/services/dashboard';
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
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>({});
  const [orders, setOrders] = useState<any[]>([]);
  const [trend, setTrend] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, ordersRes, trendRes]: any[] = await Promise.all([
        getDashboardStats(),
        getRecentOrders(),
        getOrderTrend(),
      ]);
      setStats(statsRes.data);
      setOrders(ordersRes.data);
      setTrend(trendRes.data || []);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: '今日订单', value: stats.todayOrders || 0, icon: <CalendarOutlined />, color: '#1677ff', bg: '#e6f4ff' },
    { title: '今日销售额', value: stats.todaySales || 0, icon: <DollarOutlined />, color: '#52c41a', bg: '#f6ffed', prefix: '¥', precision: 2 },
    { title: '用户总数', value: stats.userCount || 0, icon: <UserOutlined />, color: '#722ed1', bg: '#f9f0ff' },
    { title: '在售商品', value: stats.productCount || 0, icon: <ShoppingOutlined />, color: '#fa8c16', bg: '#fff7e6' },
  ];

  const quickActions = [
    { title: '新增商品', icon: <PlusOutlined />, path: '/products/create' },
    { title: '订单管理', icon: <OrderedListOutlined />, path: '/orders' },
    { title: '库存管理', icon: <ShoppingCartOutlined />, path: '/products/inventory' },
    { title: '系统设置', icon: <SettingOutlined />, path: '/settings/general' },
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

  // 简单的柱状图渲染（纯 CSS）
  const maxCount = Math.max(...trend.map((t: any) => t.count), 1);

  return (
    <div className="dashboard-page">
      {/* 统计卡片 */}
      <Row gutter={[16, 16]}>
        {statCards.map((item) => (
          <Col xs={12} sm={12} md={6} key={item.title}>
            <Card bordered={false} className="stat-card">
              <div className="stat-card-inner">
                <div className="stat-icon" style={{ background: item.bg, color: item.color }}>
                  {item.icon}
                </div>
                <Statistic
                  title={item.title}
                  value={item.value}
                  prefix={item.prefix}
                  precision={item.precision}
                />
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 快捷操作 */}
      <Card bordered={false} className="quick-actions" style={{ marginTop: 16 }}>
        <div className="section-title">快捷操作</div>
        <Space size={12} wrap>
          {quickActions.map((action) => (
            <Button
              key={action.title}
              icon={action.icon}
              onClick={() => navigate(action.path)}
              size="large"
            >
              {action.title}
            </Button>
          ))}
        </Space>
      </Card>

      <Row gutter={16} style={{ marginTop: 16 }}>
        {/* 订单趋势 */}
        <Col xs={24} lg={12}>
          <Card bordered={false} title="近 7 天订单趋势" className="trend-card">
            <div className="chart-bars">
              {trend.map((item: any) => (
                <div key={item.date} className="chart-bar-item">
                  <div className="bar-wrapper">
                    <div
                      className="bar"
                      style={{ height: `${(item.count / maxCount) * 100}%` }}
                    />
                  </div>
                  <div className="bar-label">{item.date}</div>
                  <div className="bar-value">{item.count}</div>
                </div>
              ))}
            </div>
          </Card>
        </Col>

        {/* 待办事项 */}
        <Col xs={24} lg={12}>
          <Card bordered={false} title="待处理" className="todo-card">
            <div className="todo-list">
              <div className="todo-item" onClick={() => navigate('/orders')}>
                <div className="todo-label">
                  <ClockCircleOutlined style={{ color: '#faad14' }} />
                  <span>待发货订单</span>
                </div>
                <Tag color="warning">{stats.pendingOrders || 0}</Tag>
              </div>
              <div className="todo-item" onClick={() => navigate('/finance/recharge')}>
                <div className="todo-label">
                  <WalletOutlined style={{ color: '#eb2f96' }} />
                  <span>待审核充值</span>
                </div>
                <Tag color="magenta">{stats.pendingRecharge || 0}</Tag>
              </div>
              <div className="todo-item" onClick={() => navigate('/enterprises')}>
                <div className="todo-label">
                  <TeamOutlined style={{ color: '#52c41a' }} />
                  <span>企业客户</span>
                </div>
                <Tag color="green">{stats.enterpriseCount || 0}</Tag>
              </div>
              <div className="todo-item" onClick={() => navigate('/orders')}>
                <div className="todo-label">
                  <RiseOutlined style={{ color: '#1677ff' }} />
                  <span>总订单数</span>
                </div>
                <Tag color="blue">{stats.orderCount || 0}</Tag>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* 最近订单 */}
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
