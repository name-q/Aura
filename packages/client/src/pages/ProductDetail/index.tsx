import React, { useEffect, useState } from 'react';
import { getErrorMessage } from '../../services/api';
import { useParams, Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { Button } from '../../components/ui/Button';
import { toast } from '../../components/ui/Toast';
import { productService } from '../../services/product';
import { useCartStore } from '../../stores/cart';
import type { Product } from '../../types';

const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      try {
        const data = await productService.getProductById(id);
        setProduct(data);
      } catch (err) {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Icon name="error" size={64} className="text-on-surface-variant/40" />
        <p className="font-body-md text-body-md text-on-surface-variant">商品不存在</p>
        <Link to="/" className="text-primary font-label-sm text-label-sm hover:underline">
          返回首页
        </Link>
      </div>
    );
  }

  // 安全访问数组属性
  const images = Array.isArray(product.images) ? product.images : [];
  const skus = Array.isArray(product.skus) ? product.skus : [];

  const handleAddToCart = async () => {
    setAddingToCart(true);
    try {
      await addItem({
        productId: product.id,
        skuId: skus[0]?.id || product.id,
        name: product.name,
        image: images[0] || '',
        specs: skus[0]?.specs || {},
        price: product.price,
        quantity,
        stock: product.stock ?? 0,
      });
      toast.success('已加入购物车');
    } catch (err) {
      toast.error(getErrorMessage(err, '加入购物车失败'));
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <main className="max-w-[1280px] mx-auto px-6 py-stack-lg">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 mb-stack-md font-caption text-caption text-on-surface-variant">
        <Link to="/" className="hover:text-primary transition-colors">首页</Link>
        <Icon name="chevron_right" size={14} />
        <Link to="/search" className="hover:text-primary transition-colors">全部商品</Link>
        <Icon name="chevron_right" size={14} />
        <span className="text-primary">{product.name}</span>
      </nav>

      <div className="flex flex-col lg:flex-row gap-stack-md">
        {/* Image Gallery */}
        <div className="lg:w-1/2">
          <div className="aspect-square bg-surface-container-low rounded-lg overflow-hidden flex items-center justify-center p-8 mb-4">
            {images.length > 0 ? (
              <img
                src={images[selectedImage] || images[0]}
                alt={product.name}
                className="w-full h-full object-contain mix-blend-multiply"
              />
            ) : (
              <Icon name="image" size={64} className="text-on-surface-variant/30" />
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-3">
              {images.map((img, i) => (
                <button
                  key={i}
                  className={`w-16 h-16 rounded border p-1 transition-colors ${
                    selectedImage === i
                      ? 'border-primary'
                      : 'border-surface-variant hover:border-primary/50'
                  }`}
                  onClick={() => setSelectedImage(i)}
                >
                  <img src={img} alt="" className="w-full h-full object-contain mix-blend-multiply" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:w-1/2 flex flex-col gap-6">
          <div>
            <span className="font-caption text-caption text-on-surface-variant mb-2 block">
              {product.category || ''}
            </span>
            <h1 className="font-h2 text-h2 text-primary mb-4">{product.name}</h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              {product.description || ''}
            </p>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <span className="font-h2 text-h2 text-primary">
              ¥ {(product.price ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
            </span>
            {product.originalPrice && (
              <span className="font-body-md text-body-md text-on-surface-variant line-through">
                ¥ {product.originalPrice.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            )}
          </div>

          {/* Quantity */}
          <div>
            <label className="font-label-sm text-label-sm text-on-surface block mb-2">数量</label>
            <div className="flex items-center border border-surface-variant rounded h-12 w-36">
              <button
                className="w-10 h-full flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
              >
                <Icon name="remove" size={18} />
              </button>
              <input
                className="w-16 h-full text-center font-body-md text-body-md border-none focus:ring-0 p-0 text-primary bg-transparent"
                type="text"
                value={quantity}
                readOnly
              />
              <button
                className="w-10 h-full flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
                onClick={() => setQuantity(quantity + 1)}
              >
                <Icon name="add" size={18} />
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4 pt-4">
            <Button variant="primary" size="lg" onClick={handleAddToCart} disabled={addingToCart}>
              <Icon name="add_shopping_cart" size={20} className="mr-2" />
              {addingToCart ? '添加中...' : '加入购物车'}
            </Button>
            <Button variant="outline" size="lg">
              立即购买
            </Button>
          </div>

          {/* Features */}
          <div className="flex flex-wrap gap-6 pt-6 border-t border-surface-variant">
            <div className="flex items-center gap-2">
              <Icon name="verified" size={20} className="text-on-surface-variant" />
              <span className="font-caption text-caption text-on-surface-variant">正品保证</span>
            </div>
            <div className="flex items-center gap-2">
              <Icon name="local_shipping" size={20} className="text-on-surface-variant" />
              <span className="font-caption text-caption text-on-surface-variant">免费配送</span>
            </div>
            <div className="flex items-center gap-2">
              <Icon name="autorenew" size={20} className="text-on-surface-variant" />
              <span className="font-caption text-caption text-on-surface-variant">7天无理由退换</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default ProductDetailPage;
