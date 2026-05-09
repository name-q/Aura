import React from 'react';
import { Link } from 'react-router-dom';
import {
  ClockCircleOutlined,
  CarOutlined,
  InboxOutlined,
  RollbackOutlined,
  RightOutlined,
  EditOutlined,
} from '@ant-design/icons';
import { useUserStore } from '@/stores/user';
import './Dashboard.less';

const orderStatusItems = [
  { key: 'pending', label: '待付款', icon: <ClockCircleOutlined />, count: 2 },
  { key: 'shipped', label: '待发货', icon: <CarOutlined />, count: 1 },
  { key: 'delivered', label: '待收货', icon: <InboxOutlined />, count: 3 },
  { key: 'refunding', label: '退款/售后', icon: <RollbackOutlined />, count: 0 },
];

const Dashboard: React.FC = () => {
  const { user } = useUserStore();

  return (
    <div className="dashboard">
      {/* User Info Card */}
      <div className="dashboard-user-card">
        <div className="user-card-left">
          <div className="user-avatar-lg">
            {user?.avatar ? (
              <img src={user.avatar} alt={user?.nickname} />
            ) : (
              <span>{user?.nickname?.charAt(0) || 'U'}</span>
            )}
          </div>
          <div className="user-info-detail">
            <h2 className="user-nickname">{user?.nickname}</h2>
            <p className="user-company">{user?.company}</p>
            <p className="user-contact">{user?.phone} · {user?.email}</p>
          </div>
        </div>
        <Link to="/account/profile" className="edit-profile-btn">
          <EditOutlined /> 编辑资料
        </Link>
      </div>

      {/* Order Status */}
      <div className="dashboard-section">
        <div className="section-header">
          <h3 className="section-title">我的订单</h3>
          <Link to="/account/orders" className="section-link">
            全部订单 <RightOutlined />
          </Link>
        </div>
        <div className="order-status-grid">
          {orderStatusItems.map((item) => (
            <Link
              key={item.key}
              to={`/account/orders?status=${item.key}`}
              className="order-status-item"
            >
              <div className="status-icon">{item.icon}</div>
              <span className="status-label">{item.label}</span>
              {item.count > 0 && <span className="status-badge">{item.count}</span>}
            </Link>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="dashboard-section">
        <h3 className="section-title">常用功能</h3>
        <div className="quick-actions">
          <Link to="/account/address" className="quick-action-item">
            <span className="action-label">地址管理</span>
            <RightOutlined className="action-arrow" />
          </Link>
          <Link to="/account/fund" className="quick-action-item">
            <span className="action-label">资金管理</span>
            <RightOutlined className="action-arrow" />
          </Link>
          <Link to="/account/invoice" className="quick-action-item">
            <span className="action-label">发票管理</span>
            <RightOutlined className="action-arrow" />
          </Link>
          <Link to="/account/security" className="quick-action-item">
            <span className="action-label">修改密码</span>
            <RightOutlined className="action-arrow" />
          </Link>
        </div>
      </div>

      {/* Account Balance */}
      <div className="dashboard-section">
        <div className="section-header">
          <h3 className="section-title">账户余额</h3>
          <Link to="/account/fund" className="section-link">
            查看明细 <RightOutlined />
          </Link>
        </div>
        <div className="balance-card">
          <div className="balance-amount">
            <span className="balance-label">可用余额</span>
            <span className="balance-value">¥12,580.00</span>
          </div>
          <Link to="/account/recharge" className="recharge-btn">
            充值
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
