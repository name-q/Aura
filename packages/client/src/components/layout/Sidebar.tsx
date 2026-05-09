import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export interface SidebarItem {
  label: string;
  path: string;
  icon?: string;
}

export interface SidebarProps {
  className?: string;
}

const sidebarItems: SidebarItem[] = [
  { label: '我的订单', path: '/account/orders', icon: 'receipt_long' },
  { label: '账户信息', path: '/account/profile', icon: 'person' },
  { label: '企业档案', path: '/account/company', icon: 'business' },
  { label: '余额与充值', path: '/account/fund', icon: 'account_balance_wallet' },
  { label: '收货地址', path: '/account/address', icon: 'location_on' },
  { label: '发票管理', path: '/account/invoice', icon: 'description' },
  { label: '安全设置', path: '/account/security', icon: 'shield' },
];

export const Sidebar: React.FC<SidebarProps> = ({ className = '' }) => {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/account/profile' && location.pathname === '/account') return true;
    return location.pathname === path;
  };

  return (
    <aside className={`w-full md:w-64 flex-shrink-0 ${className}`}>
      <h2 className="font-h3 text-h3 text-primary mb-stack-sm">账户中心</h2>
      <ul className="flex flex-col gap-2">
        {sidebarItems.map((item) => (
          <li key={item.path}>
            <Link
              to={item.path}
              className={`block py-3 px-4 rounded font-label-sm text-label-sm transition-colors ${
                isActive(item.path)
                  ? 'bg-surface-container text-primary font-medium'
                  : 'text-on-surface-variant hover:bg-surface-container-low'
              }`}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
};

export default Sidebar;
