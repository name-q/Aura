import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';

import { Icon } from '../../components/ui/Icon';
import { Pagination } from '../../components/ui/Pagination';
import { getImageUrl } from '../../utils/image';
import { CustomSelect } from '../../components/ui/CustomSelect';
import { searchService, type SearchResult } from '../../services/search';
import { productService } from '../../services/product';
import type { Category } from '../../types';

const sortOptions = [
  { value: 'relevance', label: '综合' },
  { value: 'newest', label: '最新' },
  { value: 'price_asc', label: '价格升序' },
  { value: 'price_desc', label: '价格降序' },
  { value: 'sales', label: '销量' },
];

const Search: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<SearchResult[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  // 搜索建议
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [hotSearches, setHotSearches] = useState<string[]>([]);
  const suggestTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const suggestBoxRef = useRef<HTMLDivElement>(null);

  const keyword = searchParams.get('keyword') || '';
  const categoryId = searchParams.get('categoryId') || undefined;
  const sort = searchParams.get('sort') || 'relevance';
  const minPrice = searchParams.get('minPrice') ? parseFloat(searchParams.get('minPrice')!) : undefined;
  const maxPrice = searchParams.get('maxPrice') ? parseFloat(searchParams.get('maxPrice')!) : undefined;
  const page = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = 20;

  const [searchInput, setSearchInput] = useState(keyword);
  const [priceMin, setPriceMin] = useState(minPrice?.toString() || '');
  const [priceMax, setPriceMax] = useState(maxPrice?.toString() || '');

  // 获取分类
  useEffect(() => {
    productService.getCategories().then((cats) => {
      setCategories(Array.isArray(cats) ? cats : []);
    }).catch(() => setCategories([]));
  }, []);

  // 获取热搜
  useEffect(() => {
    searchService.getHotSearches().then(setHotSearches).catch(() => {});
  }, []);

  // 搜索
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const result = await searchService.search({
        keyword,
        categoryId,
        minPrice,
        maxPrice,
        sort: sort as any,
        page,
        pageSize,
      });
      setProducts(result.items);
      setTotal(result.total);
    } catch {
      setProducts([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [keyword, categoryId, sort, minPrice, maxPrice, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    setSearchInput(keyword);
  }, [keyword]);

  // 搜索建议 debounce
  const handleInputChange = (value: string) => {
    setSearchInput(value);
    if (suggestTimerRef.current) clearTimeout(suggestTimerRef.current);
    if (!value.trim()) {
      setSuggestions([]);
      return;
    }
    suggestTimerRef.current = setTimeout(async () => {
      try {
        const result = await searchService.suggest(value.trim());
        setSuggestions(result);
        setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      }
    }, 300);
  };

  // 点击外部关闭建议
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        suggestBoxRef.current &&
        !suggestBoxRef.current.contains(e.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const handleSearch = (kw?: string) => {
    const term = (kw ?? searchInput).trim();
    setShowSuggestions(false);
    updateParams({ keyword: term || undefined, page: "1" });
  };

  const handleSortChange = (value: string) => {
    updateParams({ sort: value || undefined, page: '1' });
  };

  const handleCategoryChange = (value: string) => {
    updateParams({ categoryId: value || undefined, page: '1' });
  };

  const handlePriceFilter = () => {
    updateParams({
      minPrice: priceMin || undefined,
      maxPrice: priceMax || undefined,
      page: '1',
    });
  };

  const handlePageChange = (newPage: number) => {
    updateParams({ page: String(newPage) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 分类下拉选项
  const categoryOptions = [
    { value: '', label: '全部分类' },
    ...categories.map((cat) => ({ value: cat.id, label: cat.name })),
  ];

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
          ) : (
            <>
              <h1 className="text-2xl md:text-[40px] font-bold text-primary leading-tight">
                全部商品
              </h1>
              <p className="text-base text-on-surface-variant mt-2">
                共 {total} 件商品
                {activeCategoryName && <span> · 分类: {activeCategoryName}</span>}
              </p>
            </>
          )}
        </div>

        {/* Search Input with Suggestions */}
        <div className="relative flex gap-2 w-full md:w-auto">
          <div className="relative flex-grow md:w-[320px]">
            <span className="absolute inset-y-0 left-3 flex items-center text-on-surface-variant">
              <Icon name="search" size={20} />
            </span>
            <input
              ref={searchInputRef}
              className="w-full pl-10 pr-4 py-3 bg-surface-bright border border-surface-variant rounded-lg text-base text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-outline-variant"
              placeholder="搜索商品..."
              value={searchInput}
              onChange={(e) => handleInputChange(e.target.value)}
              onFocus={() => {
                if (suggestions.length > 0) setShowSuggestions(true);
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              aria-label="搜索商品"
              autoComplete="off"
            />
            {/* Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div
                ref={suggestBoxRef}
                className="absolute top-full left-0 right-0 mt-1 bg-white border border-surface-variant rounded-lg shadow-lg z-50 overflow-hidden"
              >
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    className="w-full text-left px-4 py-2.5 text-sm text-on-surface hover:bg-surface-container-lowest transition-colors"
                    onClick={() => handleSearch(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            className="bg-primary text-on-primary text-sm font-medium py-3 px-6 rounded-lg hover:opacity-90 transition-opacity"
            style={{ maxWidth: "max-content" }}
            onClick={() => handleSearch()}
          >
            搜索
          </button>
        </div>
      </div>

      {/* Hot Searches */}
      {!keyword && hotSearches.length > 0 && (
        <div className="mb-8">
          <h3 className="text-sm font-medium text-on-surface-variant mb-3">热门搜索</h3>
          <div className="flex flex-wrap gap-2">
            {hotSearches.map((kw, i) => (
              <button
                key={i}
                onClick={() => handleSearch(kw)}
                className="px-3 py-1.5 bg-surface-container-lowest border border-surface-variant rounded-full text-sm text-on-surface hover:bg-surface-container-highest hover:border-primary transition-colors"
              >
                {kw}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      {(keyword || products.length > 0) && (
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
            {/* 价格区间 */}
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="0"
                placeholder="最低价"
                value={priceMin}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val && parseFloat(val) < 0) return;
                  setPriceMin(val);
                  if (!val) {
                    updateParams({ minPrice: undefined, maxPrice: priceMax || undefined, page: '1' });
                  }
                }}
                className="w-[80px] px-2 py-1.5 border border-surface-variant rounded text-sm focus:outline-none focus:border-primary"
              />
              <span className="text-on-surface-variant">-</span>
              <input
                type="number"
                min="0"
                placeholder="最高价"
                value={priceMax}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val && parseFloat(val) < 0) return;
                  setPriceMax(val);
                  if (!val) {
                    updateParams({ minPrice: priceMin || undefined, maxPrice: undefined, page: '1' });
                  }
                }}
                className="w-[80px] px-2 py-1.5 border border-surface-variant rounded text-sm focus:outline-none focus:border-primary"
              />
              <button
                onClick={handlePriceFilter}
                className="px-2 py-1.5 text-xs bg-surface-container-highest rounded hover:bg-primary hover:text-on-primary transition-colors"
              >
                确定
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-on-surface-variant">排序:</span>
            <CustomSelect
              options={sortOptions}
              value={sort}
              onChange={handleSortChange}
              placeholder="综合"
              className="w-[120px]"
              aria-label="排序方式"
            />
          </div>
        </div>
      )}

      {/* Products */}
      {loading ? (
        <div className="flex justify-center items-center min-h-[40vh]">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
          <Icon name="search" size={64} className="text-on-surface-variant/30" />
          <p className="text-lg font-medium text-on-surface-variant">未找到相关商品</p>
          <p className="text-sm text-outline">试试其他关键词，或浏览分类查找商品</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-6 mb-16">
            {products.map((item) => (
              <SearchProductCard key={item.id} item={item} />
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

// 搜索结果卡片（支持高亮）
const SearchProductCard: React.FC<{ item: SearchResult }> = ({ item }) => {
  const highlightName = item._highlight?.name?.[0] || item.name;

  return (
    <Link to={`/product/${item.id}`} className="group flex flex-col cursor-pointer">
      <div className="relative aspect-square bg-surface-container-low rounded overflow-hidden flex items-center justify-center p-6 mb-4">
        <img
          alt={item.name}
          className="w-full h-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
          src={getImageUrl(item.image, { width: 400 }) || '/placeholder.png'}
          loading="lazy"
        />
      </div>
      <h3
        className="text-sm font-medium text-on-surface line-clamp-2 mb-1 [&>em]:text-primary [&>em]:not-italic [&>em]:font-semibold"
        dangerouslySetInnerHTML={{ __html: highlightName }}
      />
      {item.brand && (
        <p className="text-xs text-on-surface-variant mb-1">{item.brand}</p>
      )}
      <div className="flex items-baseline gap-1 mt-auto">
        <span className="text-base font-bold text-primary">¥{item.price}/{item.unit || '件'}</span>
        {item.maxPrice > item.price && (
          <span className="text-xs text-on-surface-variant">- ¥{item.maxPrice}</span>
        )}
      </div>
      {item.salesCount > 0 && (
        <p className="text-xs text-on-surface-variant mt-0.5">已售 {item.salesCount}</p>
      )}
    </Link>
  );
};

export default Search;
