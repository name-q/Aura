import React from 'react';
import { Link } from 'react-router-dom';
import { Tag } from 'antd';
import type { Product } from '@/types';
import './ProductCard.less';

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const discount = product.originalPrice
    ? Math.round((1 - product.price / product.originalPrice) * 100)
    : 0;

  return (
    <Link to={`/product/${product.id}`} className="product-card">
      <div className="product-card-image">
        <img src={product.images[0]} alt={product.name} loading="lazy" />
        {product.tags.length > 0 && (
          <div className="product-card-tags">
            {product.tags.map((tag) => (
              <Tag key={tag} className="product-tag">
                {tag}
              </Tag>
            ))}
          </div>
        )}
        {discount > 0 && <span className="product-discount">-{discount}%</span>}
      </div>
      <div className="product-card-info">
        <h3 className="product-card-name">{product.name}</h3>
        <p className="product-card-category">{product.category}</p>
        <div className="product-card-price">
          <span className="price-current">¥{product.price.toLocaleString()}</span>
          {product.originalPrice && (
            <span className="price-original">¥{product.originalPrice.toLocaleString()}</span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;
