import React from 'react';
import type { DecorationModule, BannerModule, CategoryNavModule, ProductModule } from '../types';
import './PhonePreview.less';

interface PhonePreviewProps {
  modules: DecorationModule[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

// 轮播图预览
const BannerPreview: React.FC<{ module: BannerModule }> = ({ module }) => {
  const { config } = module;
  const firstItem = config.items[0];

  if (!config.items.length) {
    return (
      <div className="preview-banner preview-empty">
        <span>轮播图 - 请添加图片</span>
      </div>
    );
  }

  return (
    <div className="preview-banner">
      {firstItem.image ? (
        <img src={firstItem.image} alt={firstItem.title} />
      ) : (
        <div className="preview-banner-placeholder" />
      )}
      {firstItem.title && (
        <div className="preview-banner-overlay">
          <h3>{firstItem.title}</h3>
          {firstItem.subtitle && <p>{firstItem.subtitle}</p>}
        </div>
      )}
      {config.items.length > 1 && (
        <div className="preview-banner-dots">
          {config.items.map((item, i) => (
            <span key={item.id} className={i === 0 ? 'active' : ''} />
          ))}
        </div>
      )}
    </div>
  );
};

// 金刚区预览
const CategoryNavPreview: React.FC<{ module: CategoryNavModule }> = ({ module }) => {
  const { config } = module;

  if (!config.items.length) {
    return (
      <div className="preview-category-nav preview-empty">
        <span>金刚区 - 请添加导航项</span>
      </div>
    );
  }

  return (
    <div className="preview-category-nav" style={{ gridTemplateColumns: `repeat(${config.columns}, 1fr)` }}>
      {config.items.map((item) => (
        <div key={item.id} className="preview-nav-item">
          {config.style === 'image' && item.image ? (
            <img src={item.image} alt={item.name} className="preview-nav-img" />
          ) : (
            <div className="preview-nav-icon" />
          )}
          <span className="preview-nav-name">{item.name || '未命名'}</span>
        </div>
      ))}
    </div>
  );
};

// 商品推荐预览
const ProductPreview: React.FC<{ module: ProductModule }> = ({ module }) => {
  const { config } = module;
  const sourceLabel = { hot: '热门', new: '新品', category: '分类', manual: '手动' }[config.source];

  return (
    <div className="preview-product">
      <div className="preview-product-header">
        <h4>{module.title}</h4>
        <span className="preview-product-more">查看全部 →</span>
      </div>
      <div className="preview-product-grid" style={{ gridTemplateColumns: `repeat(${config.columns}, 1fr)` }}>
        {Array.from({ length: Math.min(config.limit, 4) }).map((_, i) => (
          <div key={i} className="preview-product-card">
            <div className="preview-product-img" />
            <div className="preview-product-info">
              <span className="preview-product-name">商品名称</span>
              {config.showPrice && <span className="preview-product-price">¥99.00</span>}
            </div>
          </div>
        ))}
      </div>
      <div className="preview-product-source">数据来源: {sourceLabel}</div>
    </div>
  );
};

const PhonePreview: React.FC<PhonePreviewProps> = ({ modules, selectedId, onSelect }) => {
  const renderModule = (module: DecorationModule) => {
    if (!module.visible) return null;
    switch (module.type) {
      case 'banner':
        return <BannerPreview module={module} />;
      case 'categoryNav':
        return <CategoryNavPreview module={module} />;
      case 'product':
        return <ProductPreview module={module} />;
      default:
        return null;
    }
  };

  return (
    <div className="phone-preview-wrapper">
      <div className="phone-frame">
        {/* 状态栏 */}
        <div className="phone-status-bar">
          <span className="phone-time">9:41</span>
          <div className="phone-status-icons">
            <span>●●●●</span>
          </div>
        </div>
        {/* 顶部导航 */}
        <div className="phone-header">
          <span className="phone-logo">AURA</span>
          <div className="phone-header-icons">
            <span>🔍</span>
            <span>🛒</span>
          </div>
        </div>
        {/* 模块内容 */}
        <div className="phone-content">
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
