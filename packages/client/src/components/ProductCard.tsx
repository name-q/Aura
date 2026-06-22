import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './ui/Icon';
import { getImageUrl } from '../utils/image';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  className?: string;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, className = '' }) => {
  const unit = product.unit || '件';

  return (
    <Link to={`/product/${product.id}`} className={`group flex flex-col cursor-pointer ${className}`}>
      <div className="relative aspect-square bg-surface-container-low rounded overflow-hidden flex items-center justify-center p-6 mb-4">
        <img
          alt={product.name}
          className="w-full h-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
          src={getImageUrl(product.images[0], { width: 400 })}
          loading="lazy"
        />
        <button
          className="absolute bottom-4 right-4 bg-primary text-on-primary w-10 h-10 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-[0px_10px_30px_rgba(0,0,0,0.1)] hover:scale-105"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            // TODO: add to cart
          }}
          aria-label="加入购物车"
        >
          <Icon name="add_shopping_cart" size={20} />
        </button>
      </div>
      <div className="flex flex-col gap-1">
        {product.tags && product.tags.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {product.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="font-caption text-caption text-on-surface-variant bg-surface-container rounded px-1.5 py-0.5"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        <h3 className="font-label-sm text-label-sm text-primary line-clamp-2 leading-tight">
          {product.name}
        </h3>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-body-md text-body-md font-semibold text-primary">
            ¥{product.price.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}/{unit}
          </span>
          {product.originalPrice && (
            <span className="font-caption text-caption text-on-surface-variant line-through">
              ¥{product.originalPrice.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
            </span>
          )}
        </div>
        {product.minOrder > 1 && (
          <span className="font-caption text-caption text-on-surface-variant">
            {product.minOrder}{unit}起订
          </span>
        )}
      </div>
    </Link>
  );
};

export default ProductCard;
