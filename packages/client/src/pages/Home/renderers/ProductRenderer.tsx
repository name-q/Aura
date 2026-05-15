import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../../../components/ProductCard';
import { Icon } from '../../../components/ui/Icon';
import { productService } from '../../../services/product';
import type { Product } from '../../../types';

interface ProductConfig {
  source: 'hot' | 'new' | 'category' | 'manual';
  categoryId?: string;
  productIds?: string[];
  limit: number;
  columns: number;
  showPrice: boolean;
  showSales: boolean;
  viewAllLink: { type: string; value: string };
}

interface Props {
  title: string;
  config: ProductConfig;
}

function getLinkUrl(link: { type: string; value: string }): string | null {
  switch (link.type) {
    case 'product': return `/products/${link.value}`;
    case 'category': return `/search?categoryId=${link.value}`;
    case 'search': return `/search?keyword=${link.value}`;
    case 'hot': return '/search?sortBy=sales';
    case 'new': return '/search?sortBy=newest';
    case 'url': return link.value;
    default: return null;
  }
}

const ProductRenderer: React.FC<Props> = ({ title, config }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        let data: Product[] = [];
        switch (config.source) {
          case 'hot':
            data = await productService.getHotProducts();
            break;
          case 'new':
            data = await productService.getNewProducts();
            break;
          case 'category':
            if (config.categoryId) {
              const res = await productService.getProducts({
                page: 1, categoryId: config.categoryId,
                pageSize: config.limit,
              });
              data = res.items || [];
            }
            break;
          case 'manual':
            // TODO: 批量获取指定商品
            data = await productService.getHotProducts();
            break;
        }
        setProducts(Array.isArray(data) ? data.slice(0, config.limit) : []);
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [config.source, config.categoryId, config.limit]);

  if (loading) {
    return (
      <section className="px-4 md:px-8 py-6">
        <div className="animate-pulse">
          <div className="h-6 w-32 bg-surface-container rounded mb-4" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-square bg-surface-container rounded-lg" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!products.length) return null;

  const viewAllUrl = getLinkUrl(config.viewAllLink);
  const gridCols = config.columns === 3
    ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6'
    : 'grid-cols-2 md:grid-cols-4 lg:grid-cols-6';

  return (
    <section className="px-4 md:px-8 py-6">
      <div className="flex justify-between items-end border-b border-surface-container pb-4 mb-4">
        <h2 className="font-h2 text-h2 text-primary">{title}</h2>
        {viewAllUrl && (
          <Link
            to={viewAllUrl}
            className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary flex items-center gap-1 transition-colors"
          >
            查看全部 <Icon name="arrow_forward" size={16} />
          </Link>
        )}
      </div>
      <div className={`grid ${gridCols} gap-x-4 lg:gap-x-6 gap-y-10`}>
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
};

export default ProductRenderer;
