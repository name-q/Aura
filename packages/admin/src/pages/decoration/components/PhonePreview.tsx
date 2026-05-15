import React, { useState } from 'react';
import { Tooltip } from 'antd';
import { Monitor, Smartphone } from 'lucide-react';
import type {
  DecorationModule,
  HeroBannerModule,
  HeroBannerTextModule,
  CategoryGridModule,
  CategoryBarModule,
  NewArrivalsModule,
  ProductGridModule,
  ProductShowcaseModule,
  ImageRadius,
} from '../types';
import './PhonePreview.less';

interface PhonePreviewProps {
  modules: DecorationModule[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

type PreviewMode = 'pc' | 'mobile';

// 圆角映射
function getRadiusValue(radius?: ImageRadius): string {
  switch (radius) {
    case 'none': return '0';
    case 'small': return '4px';
    case 'medium': return '8px';
    case 'large': return '16px';
    case 'full': return '50%';
    default: return '8px';
  }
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
                style={{ borderRadius: getRadiusValue(largeItem.imageRadius) }}
              />
            ) : (
              <div className="preview-bento-placeholder" />
            )}
            <div className="preview-bento-label">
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
                  style={{ borderRadius: getRadiusValue(item.imageRadius), width: 48, height: 48, objectFit: 'contain' }}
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

// ===== New Arrivals Preview =====
const NewArrivalsPreview: React.FC<{ module: NewArrivalsModule; mode: PreviewMode }> = ({ module }) => {
  const { config } = module;
  const sourceLabel = { new: '最新上架', category: '指定分类', manual: '手动选择' }[config.source];

  return (
    <div className="preview-section">
      <div className="preview-section-header">
        <h4 className="preview-section-title">{config.sectionTitle}</h4>
        <span className="preview-view-all">查看全部 →</span>
      </div>
      <div className="preview-scroll-cards">
        {Array.from({ length: Math.min(config.source === 'manual' ? (config.productIds?.length || 0) : config.limit, 3) || 3 }).map((_, i) => (
          <div key={i} className="preview-scroll-card">
            <div className="preview-scroll-card-img" />
            <div className="preview-scroll-card-tag">分类</div>
            <div className="preview-scroll-card-name">商品名称</div>
            <div className="preview-scroll-card-bottom">
              <span className="preview-scroll-card-price">¥99.00</span>
              <span className="preview-scroll-card-add">+</span>
            </div>
          </div>
        ))}
      </div>
      <div className="preview-source-tag">来源: {sourceLabel} · {config.source === 'manual' ? `${config.productIds?.length || 0}个` : `最多${config.limit}个`}</div>
    </div>
  );
};

// ===== Product Grid Preview =====
const ProductGridPreview: React.FC<{ module: ProductGridModule; mode: PreviewMode }> = ({ module, mode }) => {
  const { config } = module;
  const sourceLabel = { hot: '热门', new: '新品', category: '分类', manual: '手动' }[config.source];
  const cols = mode === 'pc' ? 4 : 2;

  return (
    <div className="preview-section">
      <div className="preview-section-header">
        <h4 className="preview-section-title">{config.sectionTitle}</h4>
        <span className="preview-view-all">查看全部 →</span>
      </div>
      <div className="preview-product-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: Math.min(config.source === 'manual' ? (config.productIds?.length || 0) : config.limit, mode === 'pc' ? 8 : 4) || (mode === 'pc' ? 4 : 2) }).map((_, i) => (
          <div key={i} className="preview-product-card">
            <div className="preview-product-img" />
            <div className="preview-product-info">
              <span className="preview-product-cat">分类 · 品牌</span>
              <span className="preview-product-name">商品名称</span>
              <span className="preview-product-price">¥99.00</span>
            </div>
          </div>
        ))}
      </div>
      <div className="preview-source-tag">来源: {sourceLabel} · {config.source === 'manual' ? `${config.productIds?.length || 0}个` : `最多${config.limit}个`}</div>
    </div>
  );
};

// ===== Product Showcase Preview =====
const ProductShowcasePreview: React.FC<{ module: ProductShowcaseModule; mode: PreviewMode }> = ({ module, mode }) => {
  const { config } = module;
  const sourceLabel = { hot: '热门', new: '新品', category: '分类', manual: '手动' }[config.source];
  const cols = mode === 'pc' ? 4 : 2;

  return (
    <div className="preview-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 }}>
        <h4 style={{ fontSize: 14, fontWeight: 600, color: '#000', fontFamily: 'Manrope, sans-serif' }}>{config.sectionTitle}</h4>
        <span style={{ fontSize: 9, color: '#5e5e5e', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 2 }}>
          查看全部 <span className="material-symbols-outlined" style={{ fontSize: 12 }}>arrow_forward</span>
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 10 }}>
        {Array.from({ length: Math.min(config.limit, mode === 'pc' ? 4 : 2) }).map((_, i) => (
          <div key={i} style={{ cursor: 'pointer' }}>
            <div style={{ background: '#f9f9f9', borderRadius: 8, aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8, marginBottom: 4, overflow: 'hidden' }}>
              <div style={{ width: '60%', height: '60%', background: '#e8e8e8', borderRadius: 4 }} />
            </div>
            <div style={{ fontSize: 10, fontWeight: 400, color: '#000', marginBottom: 1, fontFamily: 'Inter, sans-serif' }}>商品名称</div>
            <div style={{ fontSize: 8, color: '#5e5e5e', marginBottom: 4, fontFamily: 'Inter, sans-serif' }}>商品描述</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#000', fontFamily: 'Manrope, sans-serif' }}>¥99.00</div>
          </div>
        ))}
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
