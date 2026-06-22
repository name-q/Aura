import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { productService } from '../../services/product';
import { useCartStore } from '../../stores/cart';
import { toast } from '../ui/Toast';
import { getImageUrl } from '../../utils/image';
import type { Product } from '../../types';
import type { ProductGridConfig } from './types';
import { getLinkUrl } from './types';

interface Props {
  config: ProductGridConfig;
}

const ProductGrid: React.FC<Props> = ({ config }) => {
  const { sectionTitle, source, categoryId, productIds, limit, viewAllLink } = config;
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const addItem = useCartStore((s) => s.addItem);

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

  const handleAddToCart = async (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();

    // 未登录跳转登录页
    if (!localStorage.getItem('aura_token')) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    try {
      const minOrder = (product as any).minOrder || 1;
      await addItem({
        productId: product.id,
        skuId: (product as any).skuId || product.id,
        name: product.name,
        image: product.images?.[0] || '',
        specs: {},
        price: Number(product.price) || 0,
        quantity: minOrder,
        stock: (product as any).stock ?? product.stock ?? 999,
        unit: (product as any).unit || '件',
        minOrder,
      });
      toast.success('已加入购物车');
    } catch (err: any) {
      if (err?._httpStatus === 403) {
        toast.error(err?.message || '企业审核未通过，暂时无法加购');
      } else {
        toast.error('加入购物车失败');
      }
    }
  };

  if (loading) {
    return (
      <section>
        <div className="flex justify-between items-end mb-stack-sm">
          <div className="h-8 w-40 bg-surface-container rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-4 lg:gap-x-6 gap-y-10">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-square bg-surface-container rounded-lg mb-4" />
              <div className="h-3 w-16 bg-surface-container rounded mb-2" />
              <div className="h-4 w-full bg-surface-container rounded" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!products.length) return null;

  return (
    <section>
      <div className="flex justify-between items-end border-b border-surface-container pb-4 mb-6">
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
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-4 lg:gap-x-6 gap-y-10">
        {products.map((product) => (
          <Link
            key={product.id}
            to={`/product/${product.id}`}
            className="group flex flex-col cursor-pointer"
          >
            <div className="relative aspect-square bg-surface-container-low rounded overflow-hidden flex items-center justify-center p-6 mb-4">
              {product.images?.[0] ? (
                <img
                  src={getImageUrl(product.images[0], { width: 400 })}
                  alt={product.name}
                  className="w-full h-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full bg-surface-container rounded" />
              )}
              <button
                className="absolute bottom-4 right-4 bg-primary text-on-primary w-10 h-10 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-[0px_10px_30px_rgba(0,0,0,0.1)] hover:scale-105"
                onClick={(e) => handleAddToCart(e, product)}
                aria-label="加入购物车"
              >
                <Icon name="add_shopping_cart" size={20} />
              </button>
            </div>
            <div className="flex flex-col gap-1">
            {product.tags && product.tags.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {product.tags.slice(0, 2).map((tag) => (
                  <span key={tag} className="font-caption text-caption text-on-surface-variant bg-surface-container rounded px-1.5 py-0.5">{tag}</span>
                ))}
              </div>
            )}
              <h3 className="font-label-sm text-label-sm text-primary line-clamp-2 leading-tight">
                {product.name}
              </h3>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-body-md text-body-md font-semibold text-primary">
                  ¥{Number(product.price)?.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}/{(product as any).unit || '件'}
                </span>
                {product.originalPrice && (
                  <span className="font-caption text-caption text-on-surface-variant line-through">
                    ¥{Number(product.originalPrice)?.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default ProductGrid;
