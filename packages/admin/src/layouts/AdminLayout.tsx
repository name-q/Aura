import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, theme } from 'antd';
import {
  DashboardOutlined,
  ShoppingOutlined,
  OrderedListOutlined,
  TeamOutlined,
  WalletOutlined,
  FileTextOutlined,
  SettingOutlined,
  LogoutOutlined,
  UserOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/stores/useAuthStore';
import './AdminLayout.less';

const { Header, Sider, Content } = Layout;

const menuItems = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: '工作台' },
  {
    key: '/products',
    icon: <ShoppingOutlined />,
    label: '商品管理',
    children: [
      { key: '/products/list', label: '商品列表' },
      { key: '/products/categories', label: '分类管理' },
      { key: '/products/inventory', label: '库存管理' },
    ],
  },
  { key: '/orders', icon: <OrderedListOutlined />, label: '订单管理' },
  { key: '/enterprises', icon: <TeamOutlined />, label: '企业客户' },
  {
    key: '/finance',
    icon: <WalletOutlined />,
    label: '资金管理',
    children: [
      { key: '/finance/recharge', label: '充值审核' },
      { key: '/finance/records', label: '资金流水' },
    ],
  },
  { key: '/invoices', icon: <FileTextOutlined />, label: '发票管理' },
  {
    key: '/settings',
    icon: <SettingOutlined />,
    label: '系统设置',
    children: [
      { key: '/settings/general', label: '基础设置' },
      { key: '/settings/roles', label: '角色权限' },
    ],
  },
];

const AdminLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { token: themeToken } = theme.useToken();

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: '个人信息' },
    { type: 'divider' as const },
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true },
  ];

  const handleUserMenu = ({ key }: { key: string }) => {
    if (key === 'logout') handleLogout();
  };

  // 计算当前选中和展开的菜单
  const selectedKeys = [location.pathname];
  const openKeys = menuItems
    .filter((item) => 'children' in item && item.children?.some((c) => location.pathname.startsWith(c.key)))
    .map((item) => item.key);

  return (
    <Layout className="admin-layout">
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={240}
        className="admin-sider"
        theme="light"
      >
        <div className="admin-logo">
          <img src="/logo.png" alt="Aura" className="logo-img" />
          {!collapsed && <span className="logo-text">Aura 灵光</span>}
        </div>
        <Menu
          mode="inline"
          selectedKeys={selectedKeys}
          defaultOpenKeys={openKeys}
          items={menuItems}
          onClick={handleMenuClick}
          className="admin-menu"
        />
      </Sider>
      <Layout>
        <Header className="admin-header">
          <div className="header-left">
            {React.createElement(collapsed ? MenuUnfoldOutlined : MenuFoldOutlined, {
              className: 'trigger',
              onClick: () => setCollapsed(!collapsed),
            })}
          </div>
          <div className="header-right">
            <Dropdown menu={{ items: userMenuItems, onClick: handleUserMenu }} placement="bottomRight">
              <div className="user-info">
                <Avatar size={32} icon={<UserOutlined />} src={user?.avatar} />
                <span className="username">{user?.realName || user?.username}</span>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content className="admin-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default AdminLayout;
