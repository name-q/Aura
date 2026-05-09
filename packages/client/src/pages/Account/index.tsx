import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  UserOutlined,
  EnvironmentOutlined,
  WalletOutlined,
  FileTextOutlined,
  LockOutlined,
  ShoppingOutlined,
} from '@ant-design/icons';
import { useUserStore } from '@/stores/user';
import './index.less';

const menuItems = [
  { key: '/account', label: '个人中心', icon: <UserOutlined /> },
  { key: '/account/orders', label: '我的订单', icon: <ShoppingOutlined /> },
  { key: '/account/address', label: '地址管理', icon: <EnvironmentOutlined /> },
  { key: '/account/fund', label: '资金管理', icon: <WalletOutlined /> },
  { key: '/account/invoice', label: '发票管理', icon: <FileTextOutlined /> },
  { key: '/account/security', label: '账户安全', icon: <LockOutlined /> },
];

const AccountLayout: React.FC = () => {
  const location = useLocation();
  const { user } = useUserStore();

  const currentPath = location.pathname;

  return (
    <div className="account-page">
      <div className="account-container">
        <aside className="account-sidebar">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.nickname} />
              ) : (
                <span>{user?.nickname?.charAt(0) || 'U'}</span>
              )}
            </div>
            <div className="sidebar-user-info">
              <h3 className="sidebar-username">{user?.nickname || '用户'}</h3>
              <p className="sidebar-company">{user?.company || ''}</p>
            </div>
          </div>
          <nav className="sidebar-nav">
            {menuItems.map((item) => (
              <Link
                key={item.key}
                to={item.key}
                className={`sidebar-nav-item ${currentPath === item.key ? 'active' : ''}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
        </aside>
        <main className="account-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AccountLayout;
