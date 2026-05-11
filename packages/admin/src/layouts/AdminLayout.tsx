import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Popover, Badge, List, Button, Typography } from 'antd';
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
  BellOutlined,
  ShoppingCartOutlined,
  InboxOutlined,
  CreditCardOutlined,
  BankOutlined,
  UndoOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/stores/useAuthStore';
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  NotificationItem,
  NotificationType,
} from '@/services/notification';
import './AdminLayout.less';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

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
      { key: '/settings/users', label: '用户管理' },
    ],
  },
];

/** 通知类型图标映射 */
const typeIconMap: Record<NotificationType, React.ReactNode> = {
  ORDER: <ShoppingCartOutlined />,
  INVENTORY: <InboxOutlined />,
  RECHARGE: <CreditCardOutlined />,
  ENTERPRISE: <BankOutlined />,
  REFUND: <UndoOutlined />,
  SYSTEM: <BellOutlined />,
};

/** 相对时间格式化 */
function formatRelativeTime(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}天前`;
  return new Date(dateStr).toLocaleDateString('zh-CN');
}

const AdminLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();

  // 通知相关状态
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await getUnreadCount();
      const data = res?.data || res;
      setUnreadCount(typeof data?.count === 'number' ? data.count : 0);
    } catch {
      // 静默处理
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await getNotifications({ page: 1, pageSize: 10 });
      const data = res?.data || res;
      const list = Array.isArray(data?.list)
        ? data.list
        : Array.isArray(data?.items)
          ? data.items
          : [];
      setNotifications(list as NotificationItem[]);
    } catch {
      // 静默处理
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
    intervalRef.current = setInterval(fetchUnreadCount, 30000);

    const handleFocus = () => fetchUnreadCount();
    window.addEventListener('focus', handleFocus);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchUnreadCount]);

  const handlePopoverOpen = (open: boolean) => {
    setPopoverOpen(open);
    if (open) {
      fetchNotifications();
    }
  };

  const handleClickNotification = async (item: NotificationItem) => {
    if (!item.isRead) {
      try {
        await markAsRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // 静默处理
      }
    }
    setPopoverOpen(false);
    if (item.link) {
      navigate(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // 静默处理
    }
  };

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

  const notificationContent = (
    <div style={{ width: 360 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', borderBottom: '1px solid #f0f0f0' }}>
        <Text strong>通知</Text>
        {unreadCount > 0 && (
          <Button type="link" size="small" onClick={handleMarkAllRead}>
            全部标记已读
          </Button>
        )}
      </div>
      <List
        dataSource={notifications}
        locale={{ emptyText: '暂无通知' }}
        style={{ maxHeight: 400, overflow: 'auto' }}
        renderItem={(item) => (
          <List.Item
            onClick={() => handleClickNotification(item)}
            style={{
              cursor: 'pointer',
              padding: '12px 16px',
              opacity: item.isRead ? 0.6 : 1,
              background: item.isRead ? 'transparent' : '#fafafa',
            }}
          >
            <List.Item.Meta
              avatar={
                <span style={{ fontSize: 18, color: item.isRead ? '#999' : '#111' }}>
                  {typeIconMap[item.type] || <BellOutlined />}
                </span>
              }
              title={
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {!item.isRead && (
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#1677ff', flexShrink: 0 }} />
                  )}
                  <Text ellipsis style={{ fontSize: 13, fontWeight: item.isRead ? 400 : 500 }}>
                    {item.title}
                  </Text>
                </div>
              }
              description={
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {formatRelativeTime(item.createdAt)}
                </Text>
              }
            />
          </List.Item>
        )}
      />
      <div style={{ borderTop: '1px solid #f0f0f0', padding: '8px 16px', textAlign: 'center' }}>
        <Button
          type="link"
          size="small"
          onClick={() => {
            setPopoverOpen(false);
            navigate('/notifications');
          }}
        >
          查看全部
        </Button>
      </div>
    </div>
  );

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
            <Popover
              content={notificationContent}
              trigger="click"
              open={popoverOpen}
              onOpenChange={handlePopoverOpen}
              placement="bottomRight"
              arrow={false}
              overlayInnerStyle={{ padding: 0 }}
            >
              <Badge count={unreadCount} size="small" offset={[-2, 2]}>
                <Button
                  type="text"
                  icon={<BellOutlined style={{ fontSize: 18 }} />}
                  style={{ marginRight: 12 }}
                />
              </Badge>
            </Popover>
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
