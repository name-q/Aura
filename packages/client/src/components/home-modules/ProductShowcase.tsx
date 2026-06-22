import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { productService } from '../../services/product';
import { getImageUrl } from '../../utils/image';
import type { Product } from '../../types';
import type { ProductShowcaseConfig } from './types';
import { getLinkUrl } from './types';

interface Props {
  config: ProductShowcaseConfig;
}

const ProductShowcase: React.FC<Props> = ({ config }) => {
  const { sectionTitle, source, categoryId, productIds, limit, viewAllLink } = config;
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
            if (productIds?.length) {
              data = await productService.getProductsByIds(productIds);
            }
            break;
        }
        setProducts(Array.isArray(data) ? (source === 'manual' ? data : data.slice(0, limit)) : []);
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [source, categoryId, productIds, limit]);

  const viewAllUrl = source === 'manual' ? null : getLinkUrl(viewAllLink);

  if (loading) {
    return (
      <section>
        <div className="flex justify-between items-end mb-[16px]">
          <div className="h-8 w-40 bg-surface-container rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-[24px]">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-square bg-surface-container rounded-lg mb-[8px]" />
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
      <div className="flex justify-between items-end mb-[16px]">
        <h2 className="font-h2 text-h2 text-primary">{sectionTitle}</h2>
        {viewAllUrl && (
          <Link
            to={viewAllUrl}
            className="font-label-sm text-label-sm text-secondary hover:text-primary transition-colors flex items-center"
          >
            查看全部 <Icon name="arrow_forward" size={18} className="ml-1" />
          </Link>
        )}
      </div>

      {/* 4列网格 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-[24px]">
        {products.map((product) => (
          <Link
            key={product.id}
            to={`/product/${product.id}`}
            className="group cursor-pointer"
          >
            {/* 方形产品图 */}
            <div className="bg-surface rounded-lg aspect-square mb-[8px] overflow-hidden relative flex items-center justify-center p-4">
              {product.images?.[0] ? (
                <img
                  src={getImageUrl(product.images[0], { width: 400 })}
                  alt={product.name}
                  className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full bg-surface-container rounded" />
              )}
            </div>

            {/* 信息区 */}
            <h3 className="font-body-md text-body-md text-primary line-clamp-1">
              {product.name}
            </h3>
            <p className="font-caption text-caption text-secondary mt-1 truncate">
              {product.tags?.slice(0, 2).join(' · ') || product.description || ''}
            </p>
            <div className="font-h3 text-h3 text-primary mt-2">
              ¥{product.price?.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}/{(product as any).unit || '件'}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default ProductShowcase;
