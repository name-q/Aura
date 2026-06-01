import React, { useState, useEffect, useCallback } from 'react';
import { Tooltip } from 'antd';
import { Monitor, Smartphone } from 'lucide-react';
import request from '@/services/request';
import type {
  DecorationModule,
  HeroBannerModule,
  HeroBannerTextModule,
  CategoryGridModule,
  CategoryBarModule,
  NewArrivalsModule,
  ProductGridModule,
  ProductShowcaseModule,
} from '../types';
import './PhonePreview.less';

interface PhonePreviewProps {
  modules: DecorationModule[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

type PreviewMode = 'pc' | 'mobile';

// 预览用的商品数据类型
interface PreviewProduct {
  id: string;
  name: string;
  images: string[];
  price: string;
  salesCount: number;
  category?: string;
  tags?: string[];
  brand?: string;
}

// 获取商品数据的 hook
function usePreviewProducts(source: string, categoryId?: string, _productIds?: string[], limit = 6) {
  const [products, setProducts] = useState<PreviewProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      let res: any;
      switch (source) {
        case 'hot':
          res = await request.get('/client/products/hot', { params: { limit } });
          break;
        case 'new':
          res = await request.get('/client/products/new', { params: { limit } });
          break;
        case 'category':
          if (categoryId) {
            res = await request.get('/client/products', { params: { categoryId, page: 1, pageSize: limit } });
          }
          break;
        case 'manual':
          if (_productIds?.length) {
            res = await request.post('/client/products/by-ids', { ids: _productIds });
          }
          break;
      }
      // 响应拦截器已解包 code/data，res.data 是实际数据
      const data = res?.data || res?.items || res || [];
      const list = Array.isArray(data) ? data : (data?.items || []);
      setProducts(source === 'manual' ? list : list.slice(0, limit));
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [source, categoryId, _productIds, limit]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return { products, loading };
}


// ===== Hero Banner Preview =====
const HeroBannerPreview: React.FC<{ module: HeroBannerModule; mode: PreviewMode }> = ({ module, mode }) => {
  const { config } = module;
  const slide = config.slides[0];

  if (!config.slides.length) {
    return (
      <div className={`preview-hero-banner preview-empty ${mode === 'pc' ? 'preview-hero-pc' : 'preview-hero-mobile'}`}>
        <span>Hero Banner - 请添加幻灯片</span>
      </div>
    );
  }

  const bgStyle: React.CSSProperties = slide.image
    ? { backgroundImage: `url('${slide.image}')`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)' };

  return (
    <div className={`preview-hero-banner ${mode === 'pc' ? 'preview-hero-pc' : 'preview-hero-mobile'}`} style={bgStyle}>
      <div className="preview-hero-overlay" />
      <div className="preview-hero-content">
        {slide.title && <h3 className="preview-hero-title">{slide.title}</h3>}
        {slide.subtitle && <p className="preview-hero-subtitle">{slide.subtitle}</p>}
        {slide.ctaText && <span className="preview-hero-cta">{slide.ctaText}</span>}
      </div>
      {config.slides.length > 1 && (
        <div className="preview-hero-dots">
          {config.slides.map((_, i) => (
            <span key={i} className={i === 0 ? 'active' : ''} />
          ))}
        </div>
      )}
    </div>
  );
};

// ===== Hero Banner Text Preview =====
const HeroBannerTextPreview: React.FC<{ module: HeroBannerTextModule; mode: PreviewMode }> = ({ module, mode }) => {
  const { config } = module;

  return (
    <div
      className="preview-hero-text"
      style={{
        display: 'flex',
        flexDirection: mode === 'mobile' ? 'column' : 'row',
        alignItems: 'stretch',
        background: '#f9f9f9',
        borderRadius: 12,
        overflow: 'hidden',
        minHeight: mode === 'mobile' ? 200 : 260,
      }}
    >
      {/* 左侧文字 */}
      <div style={{ flex: 1, padding: mode === 'mobile' ? 16 : 32, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <h3 style={{ fontSize: mode === 'pc' ? 20 : 14, fontWeight: 700, marginBottom: 8, color: '#000', fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
          {config.heading || '标题'}
        </h3>
        <p style={{ fontSize: mode === 'pc' ? 11 : 9, color: '#5e5e5e', marginBottom: 16, lineHeight: 1.6, fontFamily: 'Inter, sans-serif', maxWidth: 280 }}>
          {config.description || '描述文字'}
        </p>
        <div style={{ display: 'flex', gap: 6 }}>
          {config.primaryBtnText && (
            <span style={{ fontSize: 10, background: '#000', color: '#fff', padding: '5px 12px', borderRadius: 6, fontWeight: 500 }}>
              {config.primaryBtnText}
            </span>
          )}
          {config.secondaryBtnText && (
            <span style={{ fontSize: 10, border: '1px solid #cfc4c5', color: '#000', padding: '5px 12px', borderRadius: 6, fontWeight: 500 }}>
              {config.secondaryBtnText}
            </span>
          )}
        </div>
      </div>
      {/* 右侧图片 */}
      <div
        style={{
          flex: 1,
          minHeight: mode === 'mobile' ? 160 : 260,
          background: config.image ? undefined : '#eeeeee',
          position: 'relative',
        }}
      >
        {config.image ? (
          <img
            src={config.image}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }}
          />
        ) : (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', fontSize: 11 }}>
            右侧图片
          </div>
        )}
      </div>
    </div>
  );
};

// ===== Category Grid Preview =====
const CategoryGridPreview: React.FC<{ module: CategoryGridModule; mode: PreviewMode }> = ({ module, mode }) => {
  const { config } = module;

  if (!config.items.length) {
    return (
      <div className="preview-section preview-empty">
        <span>大类精选 - 请添加网格项</span>
      </div>
    );
  }

  const largeItem = config.items.find((i) => i.size === 'large');
  const otherItems = config.items.filter((i) => i.size !== 'large');

  return (
    <div className="preview-section">
      <h4 className="preview-section-title">{config.sectionTitle}</h4>
      <div className={`preview-bento-grid ${mode === 'pc' ? 'preview-bento-pc' : ''}`}>
        {largeItem && (
          <div className="preview-bento-large" style={{ borderRadius: 8 }}>
            {largeItem.image ? (
              <img
                src={largeItem.image}
                alt={largeItem.title}
                className="preview-bento-large-img"
                style={{ borderRadius: '8px' }}
              />
            ) : (
              <div className="preview-bento-placeholder" />
            )}
            <div className="preview-bento-label">
              {largeItem.tag && (
                <span style={{ fontSize: 10, background: "#fff", padding: "2px 6px", borderRadius: 2, marginBottom: 4, display: "inline-block", maxWidth: "max-content" }}>{largeItem.tag}</span>
              )}
              <span className="preview-bento-label-title">{largeItem.title}</span>
              {largeItem.subtitle && (
                <span className="preview-bento-label-desc">{largeItem.subtitle}</span>
              )}
            </div>
          </div>
        )}
        <div className="preview-bento-small-group">
          {otherItems.map((item) => (
            <div
              key={item.id}
              className="preview-bento-small"
              style={{
                borderRadius: 8,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 12,
                border: '1px solid rgba(207,196,197,0.3)',
              }}
            >
              {item.image ? (
                <img
                  src={item.image}
                  alt={item.title}
                  className="preview-bento-small-img"
                  style={{ borderRadius: '8px', width: 48, height: 48, objectFit: 'contain' }}
                />
              ) : (
                <div className="preview-bento-icon" />
              )}
              <div className="preview-bento-text">
                <span className="preview-bento-name">{item.title}</span>
                {item.subtitle && (
                  <span className="preview-bento-desc">{item.subtitle}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ===== Category Bar Preview =====
const CategoryBarPreview: React.FC<{ module: CategoryBarModule; mode: PreviewMode }> = ({ module }) => {
  const { config } = module;

  if (!config.items.length) {
    return (
      <div className="preview-section preview-empty">
        <span>分类导航条 - 请添加导航项</span>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        borderTop: '1px solid #cfc4c5',
        borderBottom: '1px solid #cfc4c5',
        overflow: 'hidden',
      }}
    >
      {config.items.map((item, idx) => (
        <div
          key={item.id}
          style={{
            flex: 1,
            minWidth: 60,
            padding: '10px 4px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
            borderLeft: idx > 0 ? '1px solid #cfc4c5' : undefined,
          }}
        >
          <span
            className="material-symbols-outlined"
            style={{ fontSize: 20, color: '#5e5e5e' }}
          >
            {item.icon || 'category'}
          </span>
          <span style={{ fontSize: 9, color: '#000', textAlign: 'center', fontWeight: 500 }}>{item.label}</span>
        </div>
      ))}
    </div>
  );
};

// ===== New Arrivals Preview (真实数据) =====
const NewArrivalsPreview: React.FC<{ module: NewArrivalsModule; mode: PreviewMode }> = ({ module }) => {
  const { config } = module;
  const { products, loading } = usePreviewProducts(config.source, config.categoryId, config.productIds, config.limit);
  const sourceLabel = { new: '最新上架', category: '指定分类', manual: '手动选择' }[config.source];

  return (
    <div className="preview-section">
      <div className="preview-section-header">
        <h4 className="preview-section-title">{config.sectionTitle}</h4>
        <span className="preview-view-all">查看全部 →</span>
      </div>
      <div className="preview-scroll-cards">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="preview-scroll-card">
              <div className="preview-scroll-card-img" style={{ background: '#f0f0f0', animation: 'pulse 1.5s infinite' }} />
              <div style={{ height: 8, width: '40%', background: '#f0f0f0', borderRadius: 2, marginBottom: 4 }} />
              <div style={{ height: 10, width: '70%', background: '#f0f0f0', borderRadius: 2 }} />
            </div>
          ))
        ) : products.length > 0 ? (
          products.slice(0, 3).map((product) => (
            <div key={product.id} className="preview-scroll-card">
              <div className="preview-scroll-card-img" style={{ position: 'relative', overflow: 'hidden' }}>
                {product.images?.[0] ? (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', position: 'absolute', inset: 0, padding: 8 }}
                  />
                ) : (
                  <div style={{ width: '100%', height: '100%', background: '#f5f5f5' }} />
                )}
              </div>
              {product.tags && product.tags.length > 0 && (
                <div className="preview-scroll-card-tag">{product.tags.slice(0, 2).join(" · ")}</div>
              )}
              <div className="preview-scroll-card-name">{product.name}</div>
              <div className="preview-scroll-card-bottom">
                <span className="preview-scroll-card-price">¥{Number(product.price).toFixed(2)}</span>
                <span className="preview-scroll-card-add">+</span>
              </div>
            </div>
          ))
        ) : (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="preview-scroll-card">
              <div className="preview-scroll-card-img" />
              <div className="preview-scroll-card-tag">标签</div>
              <div className="preview-scroll-card-name">暂无商品</div>
              <div className="preview-scroll-card-bottom">
                <span className="preview-scroll-card-price">¥0.00</span>
                <span className="preview-scroll-card-add">+</span>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="preview-source-tag">来源: {sourceLabel} · {config.source === 'manual' ? `${config.productIds?.length || 0}个` : `最多${config.limit}个`}</div>
    </div>
  );
};

// ===== Product Grid Preview (真实数据) =====
const ProductGridPreview: React.FC<{ module: ProductGridModule; mode: PreviewMode }> = ({ module, mode }) => {
  const { config } = module;
  const cols = mode === 'pc' ? 4 : 2;
  const displayLimit = mode === 'pc' ? 8 : 4;
  const { products, loading } = usePreviewProducts(config.source, config.categoryId, config.productIds, config.limit);
  const sourceLabel = { hot: '热门', new: '新品', category: '分类', manual: '手动' }[config.source];

  return (
    <div className="preview-section">
      <div className="preview-section-header">
        <h4 className="preview-section-title">{config.sectionTitle}</h4>
        <span className="preview-view-all">查看全部 →</span>
      </div>
      <div className="preview-product-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {loading ? (
          Array.from({ length: displayLimit }).map((_, i) => (
            <div key={i} className="preview-product-card">
              <div className="preview-product-img" style={{ background: '#f0f0f0', animation: 'pulse 1.5s infinite' }} />
              <div className="preview-product-info">
                <span className="preview-product-cat" style={{ background: '#f0f0f0', color: 'transparent', borderRadius: 2 }}>加载中</span>
                <span className="preview-product-name" style={{ background: '#f0f0f0', color: 'transparent', borderRadius: 2 }}>加载中</span>
                <span className="preview-product-price" style={{ background: '#f0f0f0', color: 'transparent', borderRadius: 2 }}>¥0.00</span>
              </div>
            </div>
          ))
        ) : products.length > 0 ? (
          products.slice(0, displayLimit).map((product) => (
            <div key={product.id} className="preview-product-card">
              <div className="preview-product-img" style={{ position: 'relative', overflow: 'hidden' }}>
                {product.images?.[0] ? (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', position: 'absolute', inset: 0, padding: 6 }}
                  />
                ) : (
                  <div style={{ width: '100%', height: '100%', background: '#f5f5f5' }} />
                )}
              </div>
              <div className="preview-product-info">
                {product.tags && product.tags.length > 0 && <span className="preview-product-cat">{product.tags.slice(0, 2).join(" · ")}</span>}
                <span className="preview-product-name">{product.name}</span>
                <span className="preview-product-price">¥{Number(product.price).toFixed(2)}</span>
              </div>
            </div>
          ))
        ) : (
          Array.from({ length: displayLimit }).map((_, i) => (
            <div key={i} className="preview-product-card">
              <div className="preview-product-img" />
              <div className="preview-product-info">
                <span className="preview-product-cat">标签</span>
                <span className="preview-product-name">暂无商品</span>
                <span className="preview-product-price">¥0.00</span>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="preview-source-tag">来源: {sourceLabel} · {config.source === 'manual' ? `${config.productIds?.length || 0}个` : `最多${config.limit}个`}</div>
    </div>
  );
};

// ===== Product Showcase Preview (真实数据) =====
const ProductShowcasePreview: React.FC<{ module: ProductShowcaseModule; mode: PreviewMode }> = ({ module, mode }) => {
  const { config } = module;
  const cols = mode === 'pc' ? 4 : 2;
  const displayLimit = mode === 'pc' ? 4 : 2;
  const { products, loading } = usePreviewProducts(config.source, config.categoryId, config.productIds, config.limit);
  const sourceLabel = { hot: '热门', new: '新品', category: '分类', manual: '手动' }[config.source];

  return (
    <div className="preview-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 }}>
        <h4 style={{ fontSize: 14, fontWeight: 600, color: '#000', fontFamily: 'Manrope, sans-serif' }}>{config.sectionTitle}</h4>
        <span style={{ fontSize: 9, color: '#5e5e5e', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 2 }}>
          查看全部 <span className="material-symbols-outlined" style={{ fontSize: 12 }}>arrow_forward</span>
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 10, overflow: 'hidden' }}>
        {loading ? (
          Array.from({ length: displayLimit }).map((_, i) => (
            <div key={i} style={{ cursor: 'pointer' }}>
              <div style={{ background: '#f0f0f0', borderRadius: 8, aspectRatio: '1', animation: 'pulse 1.5s infinite' }} />
              <div style={{ height: 10, width: '60%', background: '#f0f0f0', borderRadius: 2, marginTop: 6, marginBottom: 2 }} />
              <div style={{ height: 12, width: '40%', background: '#f0f0f0', borderRadius: 2 }} />
            </div>
          ))
        ) : products.length > 0 ? (
          products.slice(0, displayLimit).map((product) => (
            <div key={product.id} style={{ cursor: 'pointer', overflow: 'hidden', minWidth: 0 }}>
              <div style={{ background: '#f9f9f9', borderRadius: 8, aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8, marginBottom: 4, overflow: 'hidden', position: 'relative' }}>
                {product.images?.[0] ? (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    style={{ width: '70%', height: '70%', objectFit: 'contain' }}
                  />
                ) : (
                  <div style={{ width: '60%', height: '60%', background: '#e8e8e8', borderRadius: 4 }} />
                )}
              </div>
              <div style={{ fontSize: 10, fontWeight: 400, color: '#000', marginBottom: 1, fontFamily: 'Inter, sans-serif', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{product.name}</div>
              <div style={{ fontSize: 8, color: '#5e5e5e', marginBottom: 4, fontFamily: 'Inter, sans-serif' }}>{product.tags && product.tags.length > 0 ? product.tags.slice(0, 2).join(" · ") : ""}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#000', fontFamily: 'Manrope, sans-serif' }}>¥{Number(product.price).toFixed(2)}</div>
            </div>
          ))
        ) : (
          Array.from({ length: displayLimit }).map((_, i) => (
            <div key={i} style={{ cursor: 'pointer' }}>
              <div style={{ background: '#f9f9f9', borderRadius: 8, aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8, marginBottom: 4, overflow: 'hidden' }}>
                <div style={{ width: '60%', height: '60%', background: '#e8e8e8', borderRadius: 4 }} />
              </div>
              <div style={{ fontSize: 10, fontWeight: 400, color: '#000', marginBottom: 1, fontFamily: 'Inter, sans-serif' }}>暂无商品</div>
              <div style={{ fontSize: 8, color: '#5e5e5e', marginBottom: 4, fontFamily: 'Inter, sans-serif' }}></div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#000', fontFamily: 'Manrope, sans-serif' }}>¥0.00</div>
            </div>
          ))
        )}
      </div>
      <div className="preview-source-tag">来源: {sourceLabel} · 最多{config.limit}个</div>
    </div>
  );
};

const PhonePreview: React.FC<PhonePreviewProps> = ({ modules, selectedId, onSelect }) => {
  const [mode, setMode] = useState<PreviewMode>('pc');

  const renderModule = (module: DecorationModule) => {
    if (!module.visible) return null;
    switch (module.type) {
      case 'hero_banner':
        return <HeroBannerPreview module={module} mode={mode} />;
      case 'hero_banner_text':
        return <HeroBannerTextPreview module={module} mode={mode} />;
      case 'category_grid':
        return <CategoryGridPreview module={module} mode={mode} />;
      case 'category_bar':
        return <CategoryBarPreview module={module} mode={mode} />;
      case 'new_arrivals':
        return <NewArrivalsPreview module={module} mode={mode} />;
      case 'product_grid':
        return <ProductGridPreview module={module} mode={mode} />;
      case 'product_showcase':
        return <ProductShowcasePreview module={module} mode={mode} />;
      case 'spacer': {
        const spacerConfig = (module as any).config;
        return (
          <div style={{ height: spacerConfig.height, background: spacerConfig.backgroundColor || '#ffffff', position: 'relative' }}>
            <div style={{ position: 'absolute', inset: 0, border: '1px dashed #d9d9d9', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 10, color: '#bbb' }}>{spacerConfig.height}px</span>
            </div>
          </div>
        );
      }
      default:
        return null;
    }
  };

  return (
    <div className="phone-preview-wrapper">
      {/* Mode toggle */}
      <div className="preview-mode-toggle">
        <Tooltip title="PC 预览">
          <button
            className={`preview-mode-btn ${mode === 'pc' ? 'active' : ''}`}
            onClick={() => setMode('pc')}
          >
            <Monitor size={16} />
          </button>
        </Tooltip>
        <Tooltip title="手机预览">
          <button
            className={`preview-mode-btn ${mode === 'mobile' ? 'active' : ''}`}
            onClick={() => setMode('mobile')}
          >
            <Smartphone size={16} />
          </button>
        </Tooltip>
      </div>

      {/* Preview frame */}
      <div className={`preview-frame ${mode === 'pc' ? 'preview-frame-pc' : 'preview-frame-mobile'}`}>
        {/* Simplified Header */}
        <div className="preview-header">
          <span className="preview-logo">Aura</span>
          {mode === 'pc' && (
            <div className="preview-nav-links">
              <span>首页</span>
              <span>分类</span>
              <span>采购单</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="preview-content">
          {modules.length === 0 && (
            <div className="phone-empty">
              <p>暂无模块</p>
              <p>点击左侧「添加组件」开始装修</p>
            </div>
          )}
          {modules.map((module) => (
            <div
              key={module.id}
              className={`phone-module ${selectedId === module.id ? 'phone-module-active' : ''} ${!module.visible ? 'phone-module-hidden' : ''}`}
              onClick={() => onSelect(module.id)}
            >
              {renderModule(module)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PhonePreview;
