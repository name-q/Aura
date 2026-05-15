import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import {
  HeroBanner,
  HeroBannerText,
  CategoryGrid,
  CategoryBar,
  NewArrivals,
  ProductGrid,
  ProductShowcase,
  Spacer,
  DEFAULT_HOME_MODULES,
} from '../../components/home-modules';
import type { HomeModule } from '../../components/home-modules';

// Legacy renderers for backward compatibility
import BannerRenderer from './renderers/BannerRenderer';
import CategoryNavRenderer from './renderers/CategoryNavRenderer';
import ProductRenderer from './renderers/ProductRenderer';

const NEW_MODULE_TYPES = [
  'hero_banner', 'hero_banner_text',
  'category_grid', 'category_bar',
  'new_arrivals',
  'product_grid', 'product_showcase',
];

const Home: React.FC = () => {
  const [modules, setModules] = useState<HomeModule[]>([]);
  const [legacyModules, setLegacyModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'decoration' | 'legacy' | 'default'>('default');

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 尝试获取装修配置
        const configRes = await api.get('/client/page-config/home');
        const config = configRes?.data || configRes;
        if (config && Array.isArray(config.modules) && config.modules.length > 0) {
          const mods = config.modules as any[];
          // 检测是否为新版模块类型
          const isNewFormat = mods.some((m: any) => NEW_MODULE_TYPES.includes(m.type));
          if (isNewFormat) {
            setModules(mods as HomeModule[]);
            setMode('decoration');
          } else {
            // Legacy format
            setLegacyModules(mods);
            setMode('legacy');
          }
          setLoading(false);
          return;
        }
      } catch {
        // 无装修配置
      }

      // 无配置时使用默认模板
      setModules(DEFAULT_HOME_MODULES);
      setMode('decoration');
      setLoading(false);
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // 新版装修模式
  if (mode === 'decoration') {
    return (
      <>
        {modules
          .filter((m) => m.visible !== false)
          .map((module) => {
            switch (module.type) {
              case 'hero_banner':
                return <HeroBanner key={module.id} config={module.config} />;
              case 'hero_banner_text':
                return <HeroBannerText key={module.id} config={module.config} />;
              case 'category_grid':
                return (
                  <div key={module.id} className="max-w-[1280px] mx-auto px-6 mb-stack-md">
                    <CategoryGrid config={module.config} />
                  </div>
                );
              case 'category_bar':
                return (
                  <div key={module.id} className="mb-stack-md">
                    <CategoryBar config={module.config} />
                  </div>
                );
              case 'new_arrivals':
                return (
                  <div key={module.id} className="max-w-[1280px] mx-auto px-6 mb-stack-md">
                    <NewArrivals config={module.config} />
                  </div>
                );
              case 'product_grid':
                return (
                  <div key={module.id} className="max-w-[1280px] mx-auto px-6 mb-stack-md">
                    <ProductGrid config={module.config} />
                  </div>
                );
              case 'product_showcase':
                return (
                  <div key={module.id} className="max-w-[1280px] mx-auto px-6 mb-stack-md">
                    <ProductShowcase config={module.config} />
                  </div>
                );
              case 'spacer':
                return (
                  <div key={module.id} className="max-w-[1280px] mx-auto px-6">
                    <Spacer config={(module as any).config} />
                  </div>
                );
              default:
                return null;
            }
          })}
      </>
    );
  }

  // Legacy 装修模式（兼容旧数据）
  if (mode === 'legacy') {
    return (
      <main className="max-w-[1280px] mx-auto pb-8">
        {legacyModules
          .filter((m: any) => m.visible !== false)
          .map((module: any) => {
            switch (module.type) {
              case 'banner':
                return <BannerRenderer key={module.id} config={module.config} />;
              case 'categoryNav':
                return <CategoryNavRenderer key={module.id} config={module.config} />;
              case 'product':
                return <ProductRenderer key={module.id} title={module.title} config={module.config} />;
              default:
                return null;
            }
          })}
      </main>
    );
  }

  return null;
};

export default Home;
