import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { productService } from '../../services/product';
import type { Product } from '../../types';
import type { ProductShowcaseConfig } from './types';
import { getLinkUrl } from './types';

interface Props {
  config: ProductShowcaseConfig;
}

const ProductShowcase: React.FC<Props> = ({ config }) => {
  const { sectionTitle, source, categoryId, limit, viewAllLink } = config;
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        let data: Product[] = [];
        switch (source) {
          case 'hot':
            data = await productService.getHotProducts();
            break;
          case 'new':
            data = await productService.getNewProducts();
            break;
          case 'category':
            if (categoryId) {
              const res = await productService.getProducts({ page: 1, pageSize: limit, categoryId });
              data = res.items || [];
            }
            break;
          case 'manual':
            data = await productService.getHotProducts();
            break;
        }
        setProducts(Array.isArray(data) ? data.slice(0, limit) : []);
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [source, categoryId, limit]);

  const viewAllUrl = getLinkUrl(viewAllLink);

  if (loading) {
    return (
      <section>
        <div className="flex justify-between items-end mb-6">
          <div className="h-8 w-40 bg-surface-container rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-square bg-surface-container rounded-lg mb-3" />
              <div className="h-4 w-full bg-surface-container rounded mb-2" />
              <div className="h-3 w-2/3 bg-surface-container rounded" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!products.length) return null;

  return (
    <section>
      {/* 标题行 */}
      <div className="flex justify-between items-end mb-6">
        <h2 className="font-h2 text-h2 text-primary">{sectionTitle}</h2>
        {viewAllUrl && (
          <Link
            to={viewAllUrl}
            className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1"
          >
            查看全部 <Icon name="arrow_forward" size={16} />
          </Link>
        )}
      </div>

      {/* 4列网格 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {products.map((product) => (
          <Link
            key={product.id}
            to={`/product/${product.id}`}
            className="group bg-surface-container-lowest rounded-lg overflow-hidden border border-surface-container hover:shadow-md transition-shadow"
          >
            {/* 方形产品图 */}
            <div className="aspect-square bg-surface-container-lowest flex items-center justify-center p-4 overflow-hidden">
              {product.images?.[0] ? (
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full bg-surface-container rounded" />
              )}
            </div>

            {/* 信息区 */}
            <div className="p-4">
              <h3 className="font-body-md text-body-md text-primary line-clamp-1 mb-1">
                {product.name}
              </h3>
              <p className="font-caption text-caption text-on-surface-variant line-clamp-1 mb-2">
                {product.description || product.category || ''}
              </p>
              <span className="font-h3 text-h3 text-primary">
                ¥{product.price?.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default ProductShowcase;
