import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, InputNumber, Tabs, Tag, message, Spin, Breadcrumb } from 'antd';
import {
  ShoppingCartOutlined,
  HeartOutlined,
  ShareAltOutlined,
  CheckOutlined,
} from '@ant-design/icons';
import { useCartStore } from '@/stores/cart';
import { productService } from '@/services/product';
import type { Product } from '@/types';
import './index.less';

const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSpecs, setSelectedSpecs] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      setLoading(true);
      const data = await productService.getProductById(id);
      if (data) {
        setProduct(data);
        // Set default specs
        const defaults: Record<string, string> = {};
        data.specs.forEach((spec) => {
          if (spec.values.length > 0) {
            defaults[spec.name] = spec.values[0].value;
          }
        });
        setSelectedSpecs(defaults);
      }
      setLoading(false);
    };
    fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="page-loading">
        <Spin size="large" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="page-empty">
        <p>商品不存在</p>
        <Button onClick={() => navigate('/')}>返回首页</Button>
      </div>
    );
  }

  const currentSku = product.skus.find((sku) =>
    Object.entries(selectedSpecs).every(([key, value]) => sku.specs[key] === value)
  );

  const currentPrice = currentSku?.price || product.price;
  const currentOriginalPrice = currentSku?.originalPrice || product.originalPrice;
  const currentStock = currentSku?.stock || product.stock;

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      skuId: currentSku?.id || product.skus[0]?.id || product.id,
      name: product.name,
      image: product.images[0],
      specs: selectedSpecs,
      price: currentPrice,
      quantity,
      stock: currentStock,
    });
    message.success('已加入购物车');
  };

  const handleBuyNow = () => {
    handleAddToCart();
    navigate('/cart');
  };

  const tabItems = [
    {
      key: 'detail',
      label: '商品详情',
      children: (
        <div
          className="product-detail-content"
          dangerouslySetInnerHTML={{ __html: product.details }}
        />
      ),
    },
    {
      key: 'specs',
      label: '规格参数',
      children: (
        <div className="product-specs-table">
          {product.specs.map((spec) => (
            <div key={spec.name} className="spec-row">
              <span className="spec-label">{spec.name}</span>
              <span className="spec-value">{spec.values.map((v) => v.label).join(' / ')}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      key: 'reviews',
      label: '用户评价',
      children: <div className="product-reviews-empty">暂无评价</div>,
    },
  ];

  return (
    <div className="product-detail-page">
      <div className="product-detail-container">
        {/* Breadcrumb */}
        <Breadcrumb
          className="product-breadcrumb"
          items={[
            { title: <a href="/">首页</a> },
            { title: <a href={`/search?categoryId=${product.categoryId}`}>{product.category}</a> },
            { title: product.name },
          ]}
        />

        {/* Main Content */}
        <div className="product-main">
          {/* Image Gallery */}
          <div className="product-gallery">
            <div className="gallery-main">
              <img src={product.images[selectedImage]} alt={product.name} />
            </div>
            <div className="gallery-thumbs">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  className={`gallery-thumb ${idx === selectedImage ? 'active' : ''}`}
                  onClick={() => setSelectedImage(idx)}
                  aria-label={`查看图片 ${idx + 1}`}
                >
                  <img src={img} alt={`${product.name} ${idx + 1}`} />
                </button>
              ))}
            </div>
          </div>

          {/* Product Info */}
          <div className="product-info">
            <div className="product-info-header">
              {product.tags.length > 0 && (
                <div className="product-tags">
                  {product.tags.map((tag) => (
                    <Tag key={tag} className="info-tag">{tag}</Tag>
                  ))}
                </div>
              )}
              <h1 className="product-title">{product.name}</h1>
              <p className="product-desc">{product.description}</p>
            </div>

            <div className="product-price-block">
              <span className="price-current">¥{currentPrice.toLocaleString()}</span>
              {currentOriginalPrice && (
                <span className="price-original">¥{currentOriginalPrice.toLocaleString()}</span>
              )}
              {currentOriginalPrice && (
                <span className="price-discount">
                  省 ¥{(currentOriginalPrice - currentPrice).toLocaleString()}
                </span>
              )}
            </div>

            {/* Specs Selection */}
            <div className="product-specs-select">
              {product.specs.map((spec) => (
                <div key={spec.name} className="spec-group">
                  <label className="spec-group-label">{spec.name}</label>
                  <div className="spec-options">
                    {spec.values.map((val) => (
                      <button
                        key={val.value}
                        className={`spec-option ${
                          selectedSpecs[spec.name] === val.value ? 'active' : ''
                        } ${val.disabled ? 'disabled' : ''}`}
                        onClick={() =>
                          !val.disabled &&
                          setSelectedSpecs((prev) => ({ ...prev, [spec.name]: val.value }))
                        }
                        disabled={val.disabled}
                      >
                        {selectedSpecs[spec.name] === val.value && <CheckOutlined />}
                        {val.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Quantity */}
            <div className="product-quantity">
              <label className="spec-group-label">数量</label>
              <InputNumber
                min={1}
                max={currentStock}
                value={quantity}
                onChange={(val) => setQuantity(val || 1)}
              />
              <span className="stock-info">库存 {currentStock} 件</span>
            </div>

            {/* Actions */}
            <div className="product-actions">
              <Button
                type="primary"
                size="large"
                icon={<ShoppingCartOutlined />}
                onClick={handleAddToCart}
                className="btn-add-cart"
              >
                加入购物车
              </Button>
              <Button
                size="large"
                onClick={handleBuyNow}
                className="btn-buy-now"
              >
                立即购买
              </Button>
              <Button
                size="large"
                icon={<HeartOutlined />}
                className="btn-icon"
                aria-label="收藏"
              />
              <Button
                size="large"
                icon={<ShareAltOutlined />}
                className="btn-icon"
                aria-label="分享"
              />
            </div>

            {/* Service Info */}
            <div className="product-services">
              <div className="service-item">
                <CheckOutlined /> 正品保证
              </div>
              <div className="service-item">
                <CheckOutlined /> 7天无理由退换
              </div>
              <div className="service-item">
                <CheckOutlined /> 顺丰包邮
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="product-tabs">
          <Tabs items={tabItems} defaultActiveKey="detail" />
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
