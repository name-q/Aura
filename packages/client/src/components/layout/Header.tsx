import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { Badge } from '../ui/Badge';
import { useCartStore } from '../../stores/cart';

export interface HeaderProps {
  className?: string;
}

const navItems = [
  { label: '首页', path: '/' },
  { label: '分类', path: '/search' },
  { label: '采购单', path: '/purchase' },
  { label: '结算单', path: '/checkout' },
  { label: 'AI 导购', path: '/ai-guide' },
];

export const Header: React.FC<HeaderProps> = ({ className = '' }) => {
  const location = useLocation();
  const totalCount = useCartStore((s) => s.totalCount);

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <nav
      className={`bg-white sticky top-0 z-50 border-b border-gray-100 transition-all duration-200 ease-in-out ${className}`}
    >
      <div className="max-w-[1280px] mx-auto px-6 h-16 flex justify-between items-center w-full">
        {/* Logo */}
        <Link to="/" className="flex items-center">
          <img
            src="/logo_218x218.png"
            alt="Aura 灵光"
            className="h-9 w-auto object-contain"
          />
        </Link>

        {/* Navigation Links */}
        <ul className="hidden md:flex space-x-gutter">
          {navItems.map((item) => (
            <li key={item.path}>
              <Link
                to={item.path}
                className={`font-manrope text-sm font-medium tracking-tight px-2 py-1 rounded transition-all duration-200 ease-in-out ${
                  isActive(item.path)
                    ? 'text-black font-bold border-b-2 border-black'
                    : 'text-gray-500 hover:text-black hover:bg-gray-50'
                }`}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        {/* Action Icons */}
        <div className="flex items-center space-x-unit">
          <Link
            to="/search"
            className="text-black p-2 hover:bg-gray-50 rounded-full transition-all duration-200 ease-in-out flex items-center justify-center"
            aria-label="搜索"
          >
            <Icon name="search" />
          </Link>
          <Link
            to="/cart"
            className="text-black p-2 hover:bg-gray-50 rounded-full transition-all duration-200 ease-in-out flex items-center justify-center"
            aria-label="购物车"
          >
            <Badge count={totalCount()}>
              <Icon name="shopping_cart" />
            </Badge>
          </Link>
          <button
            className="text-black p-2 hover:bg-gray-50 rounded-full transition-all duration-200 ease-in-out flex items-center justify-center"
            aria-label="通知"
          >
            <Icon name="notifications" />
          </button>
          <Link
            to="/account"
            className="text-black p-2 hover:bg-gray-50 rounded-full transition-all duration-200 ease-in-out flex items-center justify-center"
            aria-label="账户"
          >
            <Icon name="account_circle" />
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default Header;
