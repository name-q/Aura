import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingCart, User, Search, type LucideIcon } from 'lucide-react';

interface TabItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

const tabs: TabItem[] = [
  { label: '首页', path: '/', icon: Home },
  { label: '分类', path: '/categories', icon: LayoutGrid },
  { label: '搜索', path: '/search', icon: Search },
  { label: '购物车', path: '/cart', icon: ShoppingCart },
  { label: '我的', path: '/account', icon: User },
];

const MobileTabBar: React.FC = () => {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-100 safe-area-pb">
      <div className="flex justify-around items-center h-14">
        {tabs.map((tab) => {
          const active = isActive(tab.path);
          const IconComp = tab.icon;
          return (
            <Link
              key={tab.path}
              to={tab.path}
              className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-colors ${
                active ? 'text-primary' : 'text-gray-400'
              }`}
              aria-label={tab.label}
            >
              <IconComp size={20} className={active ? 'text-primary' : 'text-gray-400'} />
              <span className="text-[10px] font-medium">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileTabBar;
