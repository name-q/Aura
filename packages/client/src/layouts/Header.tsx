import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input, Badge, Dropdown } from 'antd';
import {
  SearchOutlined,
  ShoppingCartOutlined,
  UserOutlined,
  HeartOutlined,
} from '@ant-design/icons';
import { useCartStore } from '@/stores/cart';
import './Header.less';

const Header: React.FC = () => {
  const [keyword, setKeyword] = useState('');
  const navigate = useNavigate();
  const totalCount = useCartStore((s) => s.totalCount);

  const handleSearch = () => {
    if (keyword.trim()) {
      navigate(`/search?keyword=${encodeURIComponent(keyword.trim())}`);
    }
  };

  const categoryItems = [
    { key: '1', label: <Link to="/search?categoryId=1">服装</Link> },
    { key: '2', label: <Link to="/search?categoryId=2">鞋靴</Link> },
    { key: '3', label: <Link to="/search?categoryId=3">箱包</Link> },
    { key: '4', label: <Link to="/search?categoryId=4">配饰</Link> },
    { key: '5', label: <Link to="/search?categoryId=5">数码</Link> },
    { key: '6', label: <Link to="/search?categoryId=6">家居</Link> },
    { key: '7', label: <Link to="/search?categoryId=7">美妆</Link> },
    { key: '8', label: <Link to="/search?categoryId=8">运动</Link> },
  ];

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="header-logo">
          <span className="logo-icon">A</span>
          <span className="logo-text">Aura</span>
        </Link>

        <nav className="header-nav">
          <Link to="/" className="nav-link">首页</Link>
          <Dropdown menu={{ items: categoryItems }} placement="bottom">
            <span className="nav-link">分类</span>
          </Dropdown>
          <Link to="/search?sortBy=newest" className="nav-link">新品</Link>
          <Link to="/search?sortBy=sales" className="nav-link">热卖</Link>
        </nav>

        <div className="header-search">
          <Input
            placeholder="搜索商品..."
            prefix={<SearchOutlined style={{ color: '#999' }} />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onPressEnter={handleSearch}
            allowClear
          />
        </div>

        <div className="header-actions">
          <Link to="/wishlist" className="action-btn" aria-label="收藏">
            <HeartOutlined />
          </Link>
          <Link to="/cart" className="action-btn" aria-label="购物车">
            <Badge count={totalCount()} size="small" offset={[2, -2]}>
              <ShoppingCartOutlined />
            </Badge>
          </Link>
          <Link to="/account" className="action-btn" aria-label="个人中心">
            <UserOutlined />
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
