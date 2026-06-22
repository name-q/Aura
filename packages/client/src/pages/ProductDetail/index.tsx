import React, { useEffect, useState, useMemo } from 'react';
import { getErrorMessage } from '../../services/api';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { Button } from '../../components/ui/Button';
import { toast } from '../../components/ui/Toast';
import { productService } from '../../services/product';
import { useCartStore } from '../../stores/cart';
import type { Product, ProductSku } from '../../types';
import { getImageUrl } from '../../utils/image';

/** 从 SKU 列表中提取规格维度和可选值 */
function extractSpecs(skus: ProductSku[]) {
  const specMap = new Map<string, Set<string>>();
  skus.forEach((sku) => {
    if (sku.specs && typeof sku.specs === 'object') {
      Object.entries(sku.specs).forEach(([key, value]) => {
        if (!specMap.has(key)) specMap.set(key, new Set());
        specMap.get(key)!.add(value as string);
      });
    }
  });
  return Array.from(specMap.entries()).map(([name, values]) => ({
    name,
    values: Array.from(values),
  }));
}

/** 根据已选规格找到匹配的 SKU */
function findMatchedSku(
  skus: ProductSku[],
  selectedSpecs: Record<string, string>
): ProductSku | null {
  const selectedKeys = Object.keys(selectedSpecs).filter((k) => selectedSpecs[k]);
  if (selectedKeys.length === 0) return null;

  return (
    skus.find((sku) => {
      if (!sku.specs || typeof sku.specs !== 'object') return false;
      return selectedKeys.every(
        (key) => (sku.specs as Record<string, string>)[key] === selectedSpecs[key]
      );
    }) || null
  );
}

/** 判断某个规格值是否可选（与已选的其他维度组合后有库存） */
function isSpecValueAvailable(
  skus: ProductSku[],
  selectedSpecs: Record<string, string>,
  specName: string,
  specValue: string
): boolean {
  const hypothetical = { ...selectedSpecs, [specName]: specValue };
  const selectedKeys = Object.keys(hypothetical).filter((k) => hypothetical[k]);

  return skus.some((sku) => {
    if (!sku.specs || typeof sku.specs !== 'object') return false;
    const specs = sku.specs as Record<string, string>;
    const matches = selectedKeys.every((key) => specs[key] === hypothetical[key]);
    return matches && sku.stock > 0;
  });
}

/** 找到第一个有库存的 SKU 的 specs */
function getFirstAvailableSkuSpecs(skus: ProductSku[]): Record<string, string> {
  const available = skus.find((sku) => sku.stock > 0);
  if (available && available.specs && typeof available.specs === 'object') {
    return { ...(available.specs as Record<string, string>) };
  }
  // 如果没有有库存的，选第一个
  if (skus.length > 0 && skus[0].specs && typeof skus[0].specs === 'object') {
    return { ...(skus[0].specs as Record<string, string>) };
  }
  return {};
}

const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1); // will be reset by minOrder effect
  const [addingToCart, setAddingToCart] = useState(false);
  const [selectedSpecs, setSelectedSpecs] = useState<Record<string, string>>({});
  const { addItem, fetchCart, toggleCheck } = useCartStore();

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

  // 默认选中第一个有库存的 SKU
  useEffect(() => {
    if (product?.skus?.length) {
      const defaultSpecs = getFirstAvailableSkuSpecs(product.skus);
      if (Object.keys(defaultSpecs).length > 0) {
        setSelectedSpecs(defaultSpecs);
      }
    }
  }, [product]);
  // 从 SKU 列表提取规格维度
  const specDimensions = useMemo(() => {
    if (!product?.skus) return [];
    return extractSpecs(product.skus);
  }, [product?.skus]);

  // 当前匹配的 SKU
  const matchedSku = useMemo(() => {
    if (!product?.skus?.length) return null;
    // 无规格商品（单SKU，specs为空）→ 直接取第一个SKU
    if (specDimensions.length === 0) return product.skus[0];
    return findMatchedSku(product.skus, selectedSpecs);
  }, [product?.skus, selectedSpecs, specDimensions]);

  // SPU 图片列表
  const spuImages = useMemo(() => {
    if (!product) return [];
    return Array.isArray(product.images)
      ? product.images.map((img: any) => (typeof img === 'string' ? img : img.url)).filter(Boolean)
      : [];
  }, [product]);

  // 当前展示的图片组：优先 SKU images > [SKU image] > SPU images
  const displayImages = useMemo(() => {
    if (matchedSku) {
      // 优先使用 SKU 多图
      if (matchedSku.images && matchedSku.images.length > 0) {
        return matchedSku.images;
      }
      // 兼容单图字段
      if (matchedSku.image) {
        return [matchedSku.image];
      }
    }
    // fallback 到 SPU 图片
    return spuImages;
  }, [matchedSku, spuImages]);

  // SKU 切换时重置选中图片索引
  useEffect(() => {
    setSelectedImage(0);
  }, [matchedSku]);

  // 当前展示的主图 URL
  const currentMainImage = useMemo(() => {
    return displayImages[selectedImage] || displayImages[0] || '';
  }, [selectedImage, displayImages]);

  // 当前价格
  const currentPrice = useMemo(() => {
    if (matchedSku) return Number(matchedSku.price);
    if (!product) return 0;
    return product.price ?? 0;
  }, [matchedSku, product]);

  // 当前库存
  const currentStock = useMemo(() => {
    if (matchedSku) return matchedSku.stock;
    if (!product?.skus?.length) return product?.stock ?? 0;
    return product.skus.reduce((sum, sku) => sum + (sku.stock || 0), 0);
  }, [matchedSku, product]);

  // 当前技术参数：优先 SKU 级别，fallback 到 SPU 级别
  const currentTechParams = useMemo(() => {
    if (matchedSku?.techParams?.length) return matchedSku.techParams;
    if (product?.techParams?.length) return product.techParams;
    return [];
  }, [matchedSku, product]);


  // 当前生效单位：SKU 优先，fallback SPU
  const currentUnit = useMemo(() => {
    if (matchedSku?.unit) return matchedSku.unit;
    return product?.unit || '件';
  }, [matchedSku, product]);

  // 当前生效起订量：SKU 优先，fallback SPU
  const currentMinOrder = useMemo(() => {
    if (matchedSku?.minOrder != null) return matchedSku.minOrder;
    return product?.minOrder || 1;
  }, [matchedSku, product]);

  // SKU 切换时重置数量为该 SKU 的起订量
  useEffect(() => {
    const minQty = matchedSku?.minOrder ?? product?.minOrder ?? 1;
    setQuantity((prev) => Math.max(prev, minQty));
  }, [matchedSku, product]);
  // 选择规格值
  const handleSelectSpec = (specName: string, specValue: string) => {
    setSelectedSpecs((prev) => ({
      ...prev,
      [specName]: prev[specName] === specValue ? '' : specValue,
    }));
  };

  // 是否所有规格都已选择
  const allSpecsSelected = useMemo(() => {
    if (specDimensions.length === 0) return true;
    return specDimensions.every((dim) => selectedSpecs[dim.name]);
  }, [specDimensions, selectedSpecs]);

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

  const skus = Array.isArray(product.skus) ? product.skus : [];

  const handleAddToCart = async () => {
    if (specDimensions.length > 0 && !allSpecsSelected) {
      toast.error('请选择完整规格');
      return;
    }

    setAddingToCart(true);
    try {
      const targetSku = matchedSku || skus[0];
      await addItem({
        productId: product.id,
        skuId: targetSku?.id || product.id,
        name: product.name,
        image: targetSku?.image || displayImages[0] || '',
        specs: targetSku?.specs || {},
        price: currentPrice,
        quantity,
        stock: currentStock,
        unit: currentUnit,
        minOrder: currentMinOrder,
      });
      toast.success('已加入购物车');
    } catch (err) {
      toast.error(getErrorMessage(err, '加入购物车失败'));
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (specDimensions.length > 0 && !allSpecsSelected) {
      toast.error('请选择完整规格');
      return;
    }

    setAddingToCart(true);
    try {
      const targetSku = matchedSku || skus[0];
      const skuId = targetSku?.id || product.id;
      await addItem({
        productId: product.id,
        skuId,
        name: product.name,
        image: targetSku?.image || displayImages[0] || '',
        specs: targetSku?.specs || {},
        price: currentPrice,
        quantity,
        stock: currentStock,
        unit: currentUnit,
        minOrder: currentMinOrder,
      });
      await fetchCart();
      const updatedItems = useCartStore.getState().items;
      updatedItems.forEach((cartItem) => {
        const shouldCheck = cartItem.productId === product.id && cartItem.skuId === skuId;
        if (cartItem.checked !== shouldCheck) {
          toggleCheck(cartItem.id);
        }
      });
      navigate('/checkout');
    } catch (err) {
      toast.error(getErrorMessage(err, '立即购买失败'));
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <main className="max-w-[1280px] mx-auto px-6 py-16">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 mb-8 font-caption text-caption text-on-surface-variant">
        <Link to="/" className="hover:text-primary transition-colors">首页</Link>
        <Icon name="chevron_right" size={14} />
        <Link to="/search" className="hover:text-primary transition-colors">全部商品</Link>
        <Icon name="chevron_right" size={14} />
        <span className="text-primary">{product.name}</span>
      </nav>

      <div className="flex flex-col lg:flex-row gap-16">
        {/* Image Gallery */}
        <div className="lg:w-3/5 flex flex-col gap-2">
          <div className="w-full aspect-[4/3] bg-surface-container-low flex items-center justify-center overflow-hidden">
            {currentMainImage ? (
              <img
                src={getImageUrl(currentMainImage)}
                alt={product.name}
                className="w-full h-full object-cover mix-blend-multiply transition-opacity duration-300"
              />
            ) : (
              <Icon name="image" size={64} className="text-on-surface-variant/30" />
            )}
          </div>
          {/* Thumbnails */}
          {displayImages.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {displayImages.map((img, i) => (
                <button
                  key={i}
                  className={`aspect-square bg-surface-container-low overflow-hidden transition-all ${
                    selectedImage === i
                      ? 'border border-on-surface'
                      : 'border border-transparent hover:border-outline-variant'
                  }`}
                  onClick={() => setSelectedImage(i)}
                >
                  <img src={getImageUrl(img)} alt="" className="w-full h-full object-cover mix-blend-multiply" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:w-2/5 flex flex-col gap-6">
          <div>
            <span className="font-caption text-caption text-on-surface-variant mb-2 block">
              {(typeof product.category === 'object' && product.category !== null
                ? (product.category as any).name
                : product.category) || ''}
            </span>
            <h1 className="font-h2 text-h2 text-primary mb-4">{product.name}</h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              {product.description || ''}
            </p>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <span className="font-h2 text-h2 text-primary">
              ¥ {currentPrice.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}/{currentUnit}
            </span>
            {product.originalPrice && !matchedSku && (
              <span className="font-body-md text-body-md text-on-surface-variant line-through">
                ¥ {product.originalPrice.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </span>
            )}
          </div>

          {/* Stock info */}
          <div className="font-caption text-caption text-on-surface-variant">
            库存：{currentStock > 0 ? `${currentStock} ${currentUnit}` : '暂无库存'}
          </div>

          {/* 起订量提示 */}
          {currentMinOrder > 1 && (
            <div className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary-fixed/50 rounded font-caption text-caption text-primary">
              <Icon name="info" size={14} />
              <span>{currentMinOrder}{currentUnit}起订</span>
            </div>
          )}

          {/* SKU Selector */}
          {specDimensions.length > 0 && (
            <div className="flex flex-col gap-4">
              {specDimensions.map((dim) => (
                <div key={dim.name}>
                  <label className="font-label-sm text-label-sm text-on-surface block mb-2">
                    {dim.name}
                    {selectedSpecs[dim.name] && (
                      <span className="text-primary ml-2">: {selectedSpecs[dim.name]}</span>
                    )}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {dim.values.map((value) => {
                      const isSelected = selectedSpecs[dim.name] === value;
                      const isAvailable = isSpecValueAvailable(
                        skus,
                        selectedSpecs,
                        dim.name,
                        value
                      );
                      const skuWithImage = skus.find(
                        (sku) =>
                          sku.image &&
                          sku.specs &&
                          (sku.specs as Record<string, string>)[dim.name] === value
                      );

                      return (
                        <button
                          key={value}
                          disabled={!isAvailable}
                          className={`
                            relative flex items-center gap-2 px-4 py-2 rounded border transition-all
                            font-label-sm text-label-sm
                            ${
                              isSelected
                                ? 'border-primary bg-primary-fixed text-on-primary-fixed'
                                : isAvailable
                                  ? 'border-surface-variant text-on-surface hover:border-primary/50'
                                  : 'border-surface-variant/50 text-on-surface-variant/40 cursor-not-allowed line-through'
                            }
                          `}
                          onClick={() => isAvailable && handleSelectSpec(dim.name, value)}
                        >
                          {skuWithImage?.image && (
                            <img
                              src={getImageUrl(skuWithImage.image, { width: 400 })}
                              alt={value}
                              className="w-6 h-6 rounded object-contain"
                            />
                          )}
                          {value}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quantity */}
          <div>
            <label className="font-label-sm text-label-sm text-on-surface block mb-2">数量</label>
            <div className="flex items-center border border-surface-variant rounded h-12 w-36">
              <button
                className="w-10 h-full flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
                onClick={() => setQuantity(Math.max(currentMinOrder, quantity - 1))}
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
                onClick={() => setQuantity(Math.min(quantity + 1, currentStock || 999))}
                disabled={quantity >= currentStock}
              >
                <Icon name="add" size={18} />
              </button>
            </div>
          </div>

          {/* 参数规格 (Quick Specs) */}
          {currentTechParams.length > 0 && (
            <div>
              <h3 className="font-label-sm text-label-sm text-primary mb-4">参数规格</h3>
              <div className="grid grid-cols-1 gap-y-0">
                {currentTechParams.map((param, idx) => (
                  <div key={idx} className="flex justify-between gap-4 py-2 border-b border-surface-container-high">
                    <span className="font-body-md text-body-md text-on-surface-variant shrink-0 max-w-[40%] break-words">{param.key}</span>
                    <span className="font-body-md text-body-md text-primary text-right break-words min-w-0">{param.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2 mt-auto">
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              onClick={handleAddToCart}
              disabled={addingToCart || currentStock === 0 || quantity < currentMinOrder}
            >
              {addingToCart ? '添加中...' : currentStock === 0 ? '暂无库存' : quantity < currentMinOrder ? `最少${currentMinOrder}${currentUnit}起订` : '加入购物车'}
            </Button>
            <Button
              variant="primary"
              size="lg"
              className="flex-1"
              onClick={handleBuyNow}
              disabled={addingToCart || currentStock === 0}
            >
              立即购买
            </Button>
          </div>
        </div>
      </div>
      {/* 商品图文详情 */}
      {product.detail && (
        <section className="mt-16 border-t border-surface-variant pt-8">
          <h2 className="font-h3 text-h3 text-on-surface mb-6">商品详情</h2>
          <div
            className="prose prose-sm max-w-none text-on-surface-variant [&_img]:rounded-lg [&_img]:my-4 [&_img]:max-w-full [&_h2]:text-on-surface [&_h2]:font-semibold [&_h2]:text-lg [&_h2]:mt-6 [&_h2]:mb-3 [&_p]:leading-relaxed [&_p]:mb-3"
            dangerouslySetInnerHTML={{ __html: product.detail }}
          />
        </section>
      )}
    </main>
  );
};

export default ProductDetailPage;
