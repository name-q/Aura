import React from 'react';
import { Card, Row, Col, Statistic, Table, Tag } from 'antd';
import {
  ShoppingCartOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import './index.less';

const DashboardPage: React.FC = () => {
  // 模拟数据，后续接入真实 API
  const stats = [
    { title: '今日订单', value: 28, icon: <ShoppingCartOutlined />, color: '#111' },
    { title: '待处理订单', value: 12, icon: <ClockCircleOutlined />, color: '#F59E0B' },
    { title: '本月销售额', value: 156800, prefix: '¥', icon: <DollarOutlined />, color: '#16A34A' },
    { title: '活跃客户', value: 45, icon: <TeamOutlined />, color: '#6366F1' },
  ];

  const pendingItems = [
    { key: '1', type: '充值审核', count: 3, status: 'warning' },
    { key: '2', type: '退款申请', count: 2, status: 'error' },
    { key: '3', type: '待发货', count: 7, status: 'processing' },
    { key: '4', type: '低库存预警', count: 5, status: 'warning' },
  ];

  const columns = [
    { title: '待办类型', dataIndex: 'type', key: 'type' },
    {
      title: '数量',
      dataIndex: 'count',
      key: 'count',
      render: (count: number, record: { status: string }) => (
        <Tag color={record.status === 'error' ? 'red' : record.status === 'warning' ? 'orange' : 'blue'}>
          {count}
        </Tag>
      ),
    },
  ];

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>工作台</h1>
        <p>欢迎回来，这是今天的运营概况</p>
      </div>

      <Row gutter={[24, 24]}>
        {stats.map((stat, index) => (
          <Col xs={24} sm={12} lg={6} key={index}>
            <Card className="stat-card">
              <div className="stat-icon" style={{ color: stat.color }}>
                {stat.icon}
              </div>
              <Statistic
                title={stat.title}
                value={stat.value}
                prefix={stat.prefix}
                valueStyle={{ fontFamily: "'Manrope', sans-serif", fontWeight: 700 }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="待办事项" className="todo-card">
            <Table
              dataSource={pendingItems}
              columns={columns}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="销售趋势" className="chart-card">
            <div className="chart-placeholder">
              <p>图表区域 - 后续接入 ECharts</p>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;
