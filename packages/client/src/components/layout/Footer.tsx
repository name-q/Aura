import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useConfigStore } from '@/stores/config';

export interface FooterProps {
  variant?: 'full' | 'simple';
  className?: string;
}

/**
 * Footer component with two variants:
 * - full: 4-column layout (brand/about/service/legal + copyright) for main pages
 * - simple: single-row (brand + links + copyright) for auth pages
 */
export const Footer: React.FC<FooterProps> = ({ variant = 'full', className = '' }) => {
  const { config, loaded, fetchConfig } = useConfigStore();

  useEffect(() => {
    if (!loaded) {
      fetchConfig();
    }
  }, [loaded, fetchConfig]);

  const copyrightText = config.copyright || '© 2026 Aura (灵光) 采购解决方案。保留所有权利。';
  const icpText = config.icp;
  const logoSrc = config.logo || '/logo_218x218.png';

  if (variant === 'simple') {
    return (
      <footer className={`w-full border-t border-surface-variant bg-surface-container-lowest mt-auto ${className}`}>
        <div className="max-w-[1280px] mx-auto px-6 py-12 flex flex-col md:flex-row justify-between items-center gap-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoSrc} alt="Aura 灵光" className="h-7 w-auto object-contain" />
            <span className="text-lg font-bold text-primary font-h3">Aura (灵光)</span>
          </Link>
          <div className="flex flex-wrap justify-center gap-6">
            <Link
              to="/privacy"
              className="font-caption text-caption text-outline hover:text-primary transition-colors"
            >
              隐私政策
            </Link>
            <Link
              to="/terms"
              className="font-caption text-caption text-outline hover:text-primary transition-colors"
            >
              服务条款
            </Link>
            <Link
              to="/support"
              className="font-caption text-caption text-outline hover:text-primary transition-colors"
            >
              企业支持
            </Link>
            <Link
              to="/logistics"
              className="font-caption text-caption text-outline hover:text-primary transition-colors"
            >
              全球物流
            </Link>
          </div>
          <div className="font-caption text-caption text-outline">
            {copyrightText}
            {icpText && <span className="ml-2">{icpText}</span>}
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className={`bg-surface border-t border-surface-container py-12 ${className}`}>
      <div className="max-w-[1280px] mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Brand */}
        <div className="flex flex-col gap-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoSrc} alt="Aura 灵光" className="h-8 w-auto object-contain" />
            <span className="font-h3 text-h3 tracking-tighter text-primary font-bold">Aura (灵光)</span>
          </Link>
          <p className="font-body-md text-on-surface-variant">
            为您提供高品质、极简的办公设备与数字体验。
          </p>
        </div>

        {/* About */}
        <div className="flex flex-col gap-4">
          <h4 className="font-h3 text-primary font-bold">关于我们</h4>
          <Link to="/about" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">
            公司简介
          </Link>
          <Link to="/careers" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">
            加入我们
          </Link>
          <Link to="/contact" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">
            联系我们
          </Link>
        </div>

        {/* Service */}
        <div className="flex flex-col gap-4">
          <h4 className="font-h3 text-primary font-bold">服务支持</h4>
          <Link to="/help/returns" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">
            售后政策
          </Link>
          <Link to="/help/faq" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">
            常见问题
          </Link>
          <Link to="/help/guide" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">
            采购指南
          </Link>
        </div>

        {/* Legal */}
        <div className="flex flex-col gap-4">
          <h4 className="font-h3 text-primary font-bold">法律声明</h4>
          <Link to="/privacy" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">
            隐私政策
          </Link>
          <Link to="/terms" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">
            用户协议
          </Link>
          <Link to="/disclaimer" className="font-body-md text-on-surface-variant hover:text-primary transition-colors">
            免责声明
          </Link>
        </div>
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
