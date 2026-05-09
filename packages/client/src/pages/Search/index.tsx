import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Input, Select, Pagination, Spin, Empty, Button, InputNumber, Space } from 'antd';
import {
  SearchOutlined,
  AppstoreOutlined,
  UnorderedListOutlined,
  FilterOutlined,
} from '@ant-design/icons';
import ProductCard from '@/components/ProductCard';
import { productService } from '@/services/product';
import type { Product, SearchParams } from '@/types';
import './index.less';

const Search: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilter, setShowFilter] = useState(false);

  const keyword = searchParams.get('keyword') || '';
  const categoryId = searchParams.get('categoryId') || undefined;
  const sortBy = (searchParams.get('sortBy') as SearchParams['sortBy']) || undefined;
  const page = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = 12;

  const [searchInput, setSearchInput] = useState(keyword);
  const [priceRange, setPriceRange] = useState<[number | undefined, number | undefined]>([
    undefined,
    undefined,
  ]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const result = await productService.getProducts({
        keyword,
        categoryId,
        sortBy,
        minPrice: priceRange[0],
        maxPrice: priceRange[1],
        page,
        pageSize,
      });
      setProducts(result.items);
      setTotal(result.total);
    } finally {
      setLoading(false);
    }
  }, [keyword, categoryId, sortBy, page, priceRange]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    setSearchInput(keyword);
  }, [keyword]);

  const updateParams = (updates: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    setSearchParams(params);
  };

  const handleSearch = () => {
    if (searchInput.trim()) {
      updateParams({ keyword: searchInput.trim(), page: '1' });
    }
  };

  const handleSortChange = (value: string) => {
    updateParams({ sortBy: value || undefined, page: '1' });
  };

  const handlePageChange = (newPage: number) => {
    updateParams({ page: String(newPage) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePriceFilter = () => {
    fetchProducts();
  };

  const sortOptions = [
    { value: '', label: '综合排序' },
    { value: 'sales', label: '销量优先' },
    { value: 'price_asc', label: '价格从低到高' },
    { value: 'price_desc', label: '价格从高到低' },
    { value: 'newest', label: '最新上架' },
  ];

  return (
    <div className="search-page">
      <div className="search-container">
        {/* Search Header */}
        <div className="search-header">
          <div className="search-input-wrapper">
            <Input
              size="large"
              placeholder="搜索商品..."
              prefix={<SearchOutlined />}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onPressEnter={handleSearch}
              allowClear
            />
            <Button type="primary" size="large" onClick={handleSearch}>
              搜索
            </Button>
          </div>
          {keyword && (
            <p className="search-result-info">
              搜索 "<strong>{keyword}</strong>" 共找到 <strong>{total}</strong> 件商品
            </p>
          )}
        </div>

        {/* Toolbar */}
        <div className="search-toolbar">
          <div className="toolbar-left">
            <Select
              value={sortBy || ''}
              onChange={handleSortChange}
              options={sortOptions}
              style={{ width: 160 }}
            />
            <Button
              icon={<FilterOutlined />}
              onClick={() => setShowFilter(!showFilter)}
              type={showFilter ? 'primary' : 'default'}
            >
              筛选
            </Button>
          </div>
          <div className="toolbar-right">
            <span className="result-count">{total} 件商品</span>
            <div className="view-toggle">
              <button
                className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
                aria-label="网格视图"
              >
                <AppstoreOutlined />
              </button>
              <button
                className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
                aria-label="列表视图"
              >
                <UnorderedListOutlined />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Panel */}
        {showFilter && (
          <div className="filter-panel">
            <div className="filter-group">
              <label>价格区间</label>
              <Space>
                <InputNumber
                  placeholder="最低价"
                  min={0}
                  value={priceRange[0]}
                  onChange={(val) => setPriceRange([val ?? undefined, priceRange[1]])}
                  style={{ width: 120 }}
                />
                <span>—</span>
                <InputNumber
                  placeholder="最高价"
                  min={0}
                  value={priceRange[1]}
                  onChange={(val) => setPriceRange([priceRange[0], val ?? undefined])}
                  style={{ width: 120 }}
                />
                <Button onClick={handlePriceFilter}>确定</Button>
              </Space>
            </div>
          </div>
        )}

        {/* Products */}
        {loading ? (
          <div className="search-loading">
            <Spin size="large" />
          </div>
        ) : products.length === 0 ? (
          <div className="search-empty">
            <Empty description="没有找到相关商品" />
          </div>
        ) : (
          <>
            <div className={`search-products ${viewMode}`}>
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {/* Pagination */}
            <div className="search-pagination">
              <Pagination
                current={page}
                total={total}
                pageSize={pageSize}
                onChange={handlePageChange}
                showSizeChanger={false}
                showTotal={(t) => `共 ${t} 件商品`}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Search;
