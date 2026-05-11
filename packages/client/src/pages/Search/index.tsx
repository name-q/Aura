import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../../components/ProductCard';
import { Icon } from '../../components/ui/Icon';
import { LucideIcon } from '../../components/ui/LucideIcon';
import { Pagination } from '../../components/ui/Pagination';
import { CustomSelect } from '../../components/ui/CustomSelect';
import { productService } from '../../services/product';
import type { Product, SearchParams, Category } from '../../types';

const sortOptions = [
  { value: '', label: '综合' },
  { value: 'newest', label: '最新' },
  { value: 'price_asc', label: '价格升序' },
  { value: 'price_desc', label: '价格降序' },
  { value: 'sales', label: '销量' },
];

const Search: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const keyword = searchParams.get('keyword') || '';
  const categoryId = searchParams.get('categoryId') || undefined;
  const sortBy = (searchParams.get('sortBy') as SearchParams['sortBy']) || undefined;
  const page = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = 15;

  const [searchInput, setSearchInput] = useState(keyword);

  useEffect(() => {
    productService.getCategories().then((cats) => {
      setCategories(Array.isArray(cats) ? cats : []);
    }).catch(() => setCategories([]));
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const result = await productService.getProducts({
        keyword,
        categoryId,
        sortBy,
        page,
        pageSize,
      });
      setProducts(Array.isArray(result?.items) ? result.items : []);
      setTotal(typeof result?.total === 'number' ? result.total : 0);
    } catch {
      setProducts([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [keyword, categoryId, sortBy, page]);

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

  const handleCategoryClick = (catId: string | undefined) => {
    updateParams({ categoryId: catId, page: '1' });
  };

  return (
    <main className="pb-stack-lg max-w-[1280px] mx-auto px-8 mt-16">
      {/* Search Header */}
      <div className="mb-stack-md flex flex-col md:flex-row justify-between items-start md:items-end border-b border-[#E5E5E5] pb-6 gap-4">
        <div>
          {keyword ? (
            <>
              <h1 className="font-h1 text-h1 text-primary">搜索结果: "{keyword}"</h1>
              <p className="font-body-md text-body-md text-on-secondary-container mt-2">
                共 {total} 件商品
              </p>
            </>
          ) : (
            <h1 className="font-h1 text-h1 text-primary">全部商品</h1>
          )}
        </div>
        {/* Search Input */}
        <div className="flex gap-2 w-full md:w-auto">
          <div className="relative flex-grow md:w-[320px]">
            <span className="absolute inset-y-0 left-3 flex items-center text-on-surface-variant">
              <Icon name="search" size={20} />
            </span>
            <input
              className="w-full pl-10 pr-4 py-3 bg-surface-bright border border-surface-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-outline-variant"
              placeholder="搜索商品..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <button
            className="bg-primary text-on-primary font-label-sm text-label-sm py-3 px-6 rounded-lg hover:opacity-90 transition-opacity"
            onClick={handleSearch}
          >
            搜索
          </button>
        </div>
      </div>

      {/* Category Navigation */}
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            onClick={() => handleCategoryClick(undefined)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium transition-all ${
              !categoryId
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary'
            }`}
          >
            全部
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleCategoryClick(cat.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium transition-all ${
                categoryId === cat.id
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary'
              }`}
            >
              {cat.icon && <LucideIcon name={cat.icon} size={16} />}
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-stack-md gap-4 bg-surface-container-lowest p-4 rounded border border-[#E5E5E5]">
        <div className="flex flex-wrap gap-4 items-center">
          <button className="flex items-center gap-2 px-4 py-2 bg-surface border border-[#E5E5E5] rounded font-label-sm text-label-sm hover:bg-surface-container transition-colors">
            品牌 <Icon name="expand_more" size={18} />
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-surface border border-[#E5E5E5] rounded font-label-sm text-label-sm hover:bg-surface-container transition-colors">
            价格区间 <Icon name="expand_more" size={18} />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-label-sm text-label-sm text-on-secondary-container">排序方式:</span>
          <CustomSelect
            options={sortOptions}
            value={sortBy || ''}
            onChange={handleSortChange}
            placeholder="综合"
            className="w-[120px]"
            aria-label="排序方式"
          />
        </div>
      </div>

      {/* Products */}
      {loading ? (
        <div className="flex justify-center items-center min-h-[40vh]">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
          <Icon name="search_off" size={64} className="text-on-surface-variant/40" />
          <p className="font-body-md text-body-md text-on-surface-variant">没有找到相关商品</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-stack-lg">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Pagination */}
          {total > pageSize && (
            <Pagination
              current={page}
              total={total}
              pageSize={pageSize}
              onChange={handlePageChange}
            />
          )}
        </>
      )}
    </main>
  );
};

export default Search;
