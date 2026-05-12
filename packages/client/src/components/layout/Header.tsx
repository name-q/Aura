import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { Badge } from '../ui/Badge';
import { useCartStore } from '../../stores/cart';
import { notificationService } from '../../services/notification';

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
  const navigate = useNavigate();
  const totalCount = useCartStore((s) => s.totalCount);
  const [unreadCount, setUnreadCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchUnreadCount = useCallback(async () => {
    // 未登录时跳过请求，避免触发 401 导致跳转循环
    const token = localStorage.getItem('aura_token');
    if (!token) return;

    try {
      const res = await notificationService.getUnreadCount();
      setUnreadCount(res.count);
    } catch {
      // 静默处理
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();

    // 每 30 秒轮询
    intervalRef.current = setInterval(fetchUnreadCount, 30000);

    // 页面 focus 时刷新
    const handleFocus = () => fetchUnreadCount();
    window.addEventListener('focus', handleFocus);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchUnreadCount]);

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
            onClick={() => navigate('/notifications')}
            className="text-black p-2 hover:bg-gray-50 rounded-full transition-all duration-200 ease-in-out flex items-center justify-center relative"
            aria-label="通知"
          >
            <Icon name="notifications" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#ff3b30] rounded-full border border-white" />
            )}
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
