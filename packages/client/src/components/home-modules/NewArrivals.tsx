import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { productService } from '../../services/product';
import { useCartStore } from '../../stores/cart';
import { toast } from '../ui/Toast';
import { getImageUrl } from '../../utils/image';
import type { Product } from '../../types';
import type { NewArrivalsConfig } from './types';
import { getLinkUrl } from './types';

interface Props {
  config: NewArrivalsConfig;
}

const NewArrivals: React.FC<Props> = ({ config }) => {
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
        if (source === 'manual' && productIds?.length) {
          data = await productService.getProductsByIds(productIds);
        } else if (source === 'category' && categoryId) {
          const res = await productService.getProducts({ page: 1, pageSize: limit, categoryId });
          data = res.items || [];
        } else {
          data = await productService.getNewProducts();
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
      await addItem({
        productId: product.id,
        skuId: (product as any).skuId || product.id,
        name: product.name,
        image: product.images?.[0] || '',
        specs: {},
        price: Number(product.price) || 0,
        quantity: 1,
        stock: (product as any).stock ?? product.stock ?? 999,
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
          <div className="h-8 w-32 bg-surface-container rounded animate-pulse" />
        </div>
        <div className="flex gap-6 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="min-w-[280px] h-[380px] bg-surface-container rounded-lg animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  if (!products.length) return null;

  return (
    <section>
      <div className="flex justify-between items-end mb-stack-sm">
        <h2 className="font-h2 text-h2 text-primary">{sectionTitle}</h2>
        {viewAllUrl && (
          <Link
            to={viewAllUrl}
            className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors flex items-center"
          >
            查看全部 <Icon name="arrow_forward" size={16} />
          </Link>
        )}
      </div>
      <div className="flex overflow-x-auto gap-6 pb-4 hide-scrollbar">
        {products.map((product) => (
          <Link
            key={product.id}
            to={`/product/${product.id}`}
            className="min-w-[280px] max-w-[280px] bg-surface-container-lowest rounded-lg border border-outline-variant/50 p-4 hover:shadow-[0_10px_30px_rgba(0,0,0,0.04)] transition-shadow group cursor-pointer flex-shrink-0 overflow-hidden"
          >
            <div className="bg-surface rounded aspect-square flex items-center justify-center mb-4 relative overflow-hidden">
              {product.images?.[0] ? (
                <img
                  src={getImageUrl(product.images[0], { width: 400 })}
                  alt={product.name}
                  className="w-48 object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
              ) : (
                <div className="w-48 h-48 bg-surface-container rounded" />
              )}
            </div>
            {product.tags && product.tags.length > 0 && (
              <div className="flex gap-1.5 flex-wrap mb-2">
                {product.tags!.slice(0, 2).map((tag) => (<span key={tag} className="font-caption text-caption bg-surface-container px-2 py-0.5 text-on-surface-variant rounded">{tag}</span>))}
              </div>
            )}
            <h4 className="font-label-sm text-label-sm text-primary mb-1 line-clamp-1">{product.name}</h4>
            <p className="font-caption text-caption text-on-surface-variant mb-3 truncate">
              {product.description || ''}
            </p>
            <div className="flex justify-between items-center">
              <span className="font-label-sm text-label-sm text-primary">
                ¥{Number(product.price)?.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
              <button
                className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center hover:bg-primary hover:text-on-primary hover:border-primary transition-colors"
                onClick={(e) => handleAddToCart(e, product)}
                aria-label="加入购物车"
              >
                <Icon name="add" size={18} />
              </button>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default NewArrivals;
