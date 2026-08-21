import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useConfigStore } from '@/stores/config';
import { useFooterStore } from '@/stores/footer';

export interface FooterProps {
  variant?: 'full' | 'simple';
  className?: string;
}

/**
 * Footer component with two variants:
 * - full: dynamic columns from API (brand + category columns) for main pages
 * - simple: single-row (brand + top links + copyright) for auth pages
 */
export const Footer: React.FC<FooterProps> = ({ variant = 'full', className = '' }) => {
  const { config, loaded: configLoaded, fetchConfig } = useConfigStore();
  const { title: footerTitle, subtitle: footerSubtitle, categories, loaded: footerLoaded, fetchFooter } = useFooterStore();

  useEffect(() => {
    if (!configLoaded) fetchConfig();
  }, [configLoaded, fetchConfig]);

  useEffect(() => {
    if (!footerLoaded) fetchFooter();
  }, [footerLoaded, fetchFooter]);

  const copyrightText = config.copyright || `© ${new Date().getFullYear()} ${config.siteName}`;
  const icpText = config.icp;
  const logoSrc = config.logo || '/logo_218x218.png';
  // 页脚品牌名优先取「页脚管理」里单独配置的标题，未配置则回落到商城名称
  const brandName = footerTitle || config.siteName;
  const brandDesc = footerSubtitle || '为您提供高品质、极简的办公设备与数字体验。';

  if (variant === 'simple') {
    // 取所有文章的前6个作为简化版链接
    const simpleLinks = categories
      .flatMap((cat) => cat.articles)
      .slice(0, 6);

    return (
      <footer className={`w-full border-t border-surface-variant bg-surface-container-lowest mt-auto ${className}`}>
        <div className="max-w-[1280px] mx-auto px-6 py-12 flex flex-col md:flex-row justify-between items-center gap-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoSrc} alt={brandName} className="h-7 w-auto object-contain" />
            <span className="text-lg font-bold text-primary font-h3">{brandName}</span>
          </Link>
          <div className="flex flex-wrap justify-center gap-6">
            {simpleLinks.length > 0 ? (
              simpleLinks.map((article) => (
                <Link
                  key={article.id}
                  to={`/pages/${article.slug}`}
                  className="font-caption text-caption text-outline hover:text-primary transition-colors"
                >
                  {article.title}
                </Link>
              ))
            ) : (
              <span className="font-caption text-caption text-outline">{brandName}</span>
            )}
          </div>
          <div className="font-caption text-caption text-outline">
            {copyrightText}
            {icpText && <span className="ml-2">{icpText}</span>}
          </div>
        </div>
      </footer>
    );
  }

  // Full variant: brand column + dynamic category columns
  return (
    <footer className={`bg-surface border-t border-surface-container py-12 ${className}`}>
      <div className="max-w-[1280px] mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Brand */}
        <div className="flex flex-col gap-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoSrc} alt={brandName} className="h-8 w-auto object-contain" />
            <span className="font-h3 text-h3 tracking-tighter text-primary font-bold">{brandName}</span>
          </Link>
          <p className="font-body-md text-on-surface-variant">
            {brandDesc}
          </p>
        </div>

        {/* Dynamic category columns */}
        {categories.length > 0 ? (
          categories.map((category) => (
            <div key={category.id} className="flex flex-col gap-4">
              <h4 className="font-h3 text-primary font-bold">{category.name}</h4>
              {category.articles.map((article) => (
                <Link
                  key={article.id}
                  to={`/pages/${article.slug}`}
                  className="font-body-md text-on-surface-variant hover:text-primary transition-colors"
                >
                  {article.title}
                </Link>
              ))}
            </div>
          ))
        ) : (
          <div className="flex flex-col gap-4">
            <h4 className="font-h3 text-primary font-bold">关于我们</h4>
            <span className="font-body-md text-on-surface-variant">加载中...</span>
          </div>
        )}
      </div>

      {/* Copyright */}
      <div className="max-w-[1280px] mx-auto px-6 mt-12 pt-8 border-t border-surface-container text-center">
        <p className="font-body-md text-on-surface-variant">
          {copyrightText}
        </p>
        {icpText && (
          <p className="font-caption text-on-surface-variant mt-2">
            {icpText}
          </p>
        )}
      </div>
    </footer>
  );
};

export default Footer;
