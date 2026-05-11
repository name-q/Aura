import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, message, Button, Space, List, Avatar } from 'antd';
import {
  ShoppingOutlined, OrderedListOutlined, TeamOutlined,
  ClockCircleOutlined, CalendarOutlined, WalletOutlined,
  DollarOutlined, RiseOutlined,
  ShoppingCartOutlined, SettingOutlined, PlusOutlined,
  FireOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { getDashboardStats, getRecentOrders, getOrderTrend, getTopProducts } from '@/services/dashboard';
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
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, ordersRes, trendRes, topRes]: any[] = await Promise.all([
        getDashboardStats(),
        getRecentOrders(),
        getOrderTrend(),
        getTopProducts(),
      ]);
      setStats(statsRes.data);
      setOrders(ordersRes.data);
      setTrend(trendRes.data || []);
      setTopProducts(topRes.data || []);
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: '今日订单', value: stats.todayOrders || 0, icon: <CalendarOutlined />, color: '#1677ff', bg: '#e6f4ff' },
    { title: '今日销售额', value: stats.todaySales || 0, icon: <DollarOutlined />, color: '#52c41a', bg: '#f6ffed', prefix: '¥', precision: 2 },
    { title: '待处理订单', value: stats.pendingOrders || 0, icon: <ClockCircleOutlined />, color: '#fa8c16', bg: '#fff7e6' },
    { title: '活跃企业数', value: stats.enterpriseCount || 0, icon: <TeamOutlined />, color: '#722ed1', bg: '#f9f0ff' },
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
        <Col xs={24} lg={14}>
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

        {/* 热销商品 TOP5 */}
        <Col xs={24} lg={10}>
          <Card bordered={false} title={<><FireOutlined style={{ color: '#fa541c' }} /> 热销商品 TOP5</>} className="top-products-card">
            <List
              dataSource={topProducts}
              renderItem={(item: any, index: number) => (
                <List.Item
                  style={{ cursor: 'pointer', padding: '10px 0' }}
                  onClick={() => navigate(`/products/edit/${item.id}`)}
                >
                  <List.Item.Meta
                    avatar={
                      <div className="top-rank-wrapper">
                        <span className={`rank-badge rank-${index + 1}`}>{index + 1}</span>
                        <Avatar
                          shape="square"
                          size={40}
                          src={item.image}
                          icon={<ShoppingOutlined />}
                          style={{ borderRadius: 6 }}
                        />
                      </div>
                    }
                    title={<span style={{ fontSize: 13 }}>{item.name}</span>}
                    description={<span style={{ fontSize: 12 }}>¥{item.price?.toFixed(2)}</span>}
                  />
                  <div style={{ fontSize: 13, color: '#8c8c8c' }}>
                    销量 <span style={{ fontWeight: 600, color: '#333' }}>{item.salesCount}</span>
                  </div>
                </List.Item>
              )}
              locale={{ emptyText: '暂无销售数据' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: 16 }}>
        {/* 待办事项 */}
        <Col xs={24} lg={10}>
          <Card bordered={false} title="待办事项" className="todo-card">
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
                  <span>活跃企业</span>
                </div>
                <Tag color="green">{stats.enterpriseCount || 0}</Tag>
              </div>
              <div className="todo-item" onClick={() => navigate('/products/inventory')}>
                <div className="todo-label">
                  <RiseOutlined style={{ color: '#1677ff' }} />
                  <span>在售商品</span>
                </div>
                <Tag color="blue">{stats.productCount || 0}</Tag>
              </div>
            </div>
          </Card>
        </Col>

        {/* 最近订单 */}
        <Col xs={24} lg={14}>
          <Card
            title="最近订单"
            bordered={false}
            extra={<Button type="link" onClick={() => navigate('/orders')}>查看全部</Button>}
          >
            <Table
              rowKey="id"
              columns={orderColumns}
              dataSource={orders}
              loading={loading}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
