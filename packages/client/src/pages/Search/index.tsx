import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../../components/ProductCard';
import { Icon } from '../../components/ui/Icon';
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

  // 获取一级分类用于筛选下拉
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

  const handleCategoryChange = (value: string) => {
    updateParams({ categoryId: value || undefined, page: '1' });
  };

  const handlePageChange = (newPage: number) => {
    updateParams({ page: String(newPage) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 构建分类下拉选项
  const categoryOptions = [
    { value: '', label: '全部分类' },
    ...categories.map((cat) => ({ value: cat.id, label: cat.name })),
  ];

  // 当前选中分类名称
  const activeCategoryName = categories.find((c) => c.id === categoryId)?.name;

  return (
    <main className="pb-16 max-w-[1280px] mx-auto px-6 md:px-8 mt-8 md:mt-16">
      {/* Search Header */}
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end border-b border-surface-variant pb-6 gap-4">
        <div>
          {keyword ? (
            <>
              <h1 className="text-2xl md:text-[40px] font-bold text-primary leading-tight">
                搜索结果: &ldquo;{keyword}&rdquo;
              </h1>
              <p className="text-base text-on-surface-variant mt-2">
                共 {total} 件商品
                {activeCategoryName && <span> · 分类: {activeCategoryName}</span>}
              </p>
            </>
          ) : categoryId && activeCategoryName ? (
            <>
              <h1 className="text-2xl md:text-[40px] font-bold text-primary leading-tight">
                {activeCategoryName}
              </h1>
              <p className="text-base text-on-surface-variant mt-2">共 {total} 件商品</p>
            </>
          ) : (
            <>
              <h1 className="text-2xl md:text-[40px] font-bold text-primary leading-tight">
                全部商品
              </h1>
              <p className="text-base text-on-surface-variant mt-2">共 {total} 件商品</p>
            </>
          )}
        </div>
        {/* Search Input */}
        <div className="flex gap-2 w-full md:w-auto">
          <div className="relative flex-grow md:w-[320px]">
            <span className="absolute inset-y-0 left-3 flex items-center text-on-surface-variant">
              <Icon name="search" size={20} />
            </span>
            <input
              className="w-full pl-10 pr-4 py-3 bg-surface-bright border border-surface-variant rounded-lg text-base text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-outline-variant"
              placeholder="搜索商品..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              aria-label="搜索商品"
            />
          </div>
          <button
            className="bg-primary text-on-primary text-sm font-medium py-3 px-6 rounded-lg hover:opacity-90 transition-opacity"
            onClick={handleSearch}
          >
            搜索
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 bg-surface-container-lowest p-4 rounded border border-surface-variant">
        <div className="flex flex-wrap gap-3 items-center">
          <CustomSelect
            options={categoryOptions}
            value={categoryId || ''}
            onChange={handleCategoryChange}
            placeholder="全部分类"
            className="w-[140px]"
            aria-label="分类筛选"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-on-surface-variant">排序:</span>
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
          <Icon name="search" size={64} className="text-on-surface-variant/30" />
          <p className="text-lg font-medium text-on-surface-variant">未找到相关商品</p>
          <p className="text-sm text-outline">
            {keyword
              ? '试试其他关键词，或浏览分类查找商品'
              : '当前筛选条件下暂无商品'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-6 mb-16">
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
