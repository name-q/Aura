import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../../components/ProductCard';
import { Icon } from '../../components/ui/Icon';
import { LucideIcon } from '../../components/ui/LucideIcon';
import { Button } from '../../components/ui/Button';
import { productService } from '../../services/product';
import api from '../../services/api';
import type { Product, Category } from '../../types';
import BannerRenderer from './renderers/BannerRenderer';
import CategoryNavRenderer from './renderers/CategoryNavRenderer';
import ProductRenderer from './renderers/ProductRenderer';

interface DecorationModule {
  type: string;
  id: string;
  title: string;
  visible: boolean;
  config: any;
}

interface PageConfigResponse {
  id: string;
  modules: DecorationModule[];
}

const Home: React.FC = () => {
  const [pageConfig, setPageConfig] = useState<PageConfigResponse | null>(null);
  const [hotProducts, setHotProducts] = useState<Product[]>([]);
  const [newProducts, setNewProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [useDecoration, setUseDecoration] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 尝试获取装修配置
        const configRes = await api.get('/client/page-config/home');
        const config = configRes?.data || configRes;
        if (config && Array.isArray(config.modules) && config.modules.length > 0) {
          setPageConfig(config);
          setUseDecoration(true);
          setLoading(false);
          return;
        }
      } catch {
        // 无装修配置，使用默认首页
      }

      // 默认首页数据
      try {
        const [hotData, newData, catData] = await Promise.all([
          productService.getHotProducts(),
          productService.getNewProducts(),
          productService.getCategories(),
        ]);
        setHotProducts(Array.isArray(hotData) ? hotData : []);
        setNewProducts(Array.isArray(newData) ? newData : []);
        setCategories(Array.isArray(catData) ? catData : []);
      } catch {
        setHotProducts([]);
        setNewProducts([]);
        setCategories([]);
      } finally {
        setLoading(false);
      }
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

  // 装修模式：动态渲染
  if (useDecoration && pageConfig) {
    return (
      <main className="max-w-[1280px] mx-auto pb-8">
        {pageConfig.modules
          .filter((m) => m.visible !== false)
          .map((module) => {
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

  // 默认首页（兼容旧逻辑）
  return (
    <>
      {/* Full Width Hero Banner */}
      <section
        className="relative w-full h-[500px] flex items-center mb-stack-md"
        style={{
          backgroundImage:
            "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAVhZXTIjkQI0ND6uqYfUOyNl-VdG7u259xb-rPvROEh-opN1otLITI0ASVkuNMqozecTjn1WVZkz5DLXhCGeIBnC3VVIBkkP8ChxW_mz5z25caMwHVmK4pWw1KF993T8le8-5NmIIX6IL1BAjt29QEk2IanR2cOnOakvWmCiNOK_Yc0aWpIsvvE1fSA5PY7re2e2hoOdKROMfDAWAxgCn8O3dsVS60zxCJIqQqvpqjrfEXhaSNikgx7hvBfTtaFoTRK332Bingnlw')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-surface-container-lowest/90 to-transparent" />
        <div className="max-w-[1280px] mx-auto px-6 w-full relative z-10">
          <div className="max-w-xl">
            <h1 className="font-h1 text-h1 text-primary mb-4">企业采购季</h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant mb-8">
              精选高品质办公设备，提升企业运转效率。限时特惠，全品类满减。
            </p>
            <Button variant="primary">立即选购</Button>
          </div>
        </div>
      </section>

      <main className="max-w-[1280px] mx-auto px-6 pb-stack-lg flex flex-col gap-stack-md">
        {/* Category Navigation */}
        {categories.length > 0 && (
          <section>
            <h2 className="font-h2 text-h2 text-primary mb-stack-sm">商品分类</h2>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
              {categories.slice(0, 16).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/search?categoryId=${cat.id}`}
                  className="flex flex-col items-center gap-2 p-4 rounded-lg border border-outline-variant/30 bg-surface hover:bg-surface-container hover:border-primary/30 transition-all duration-200 group"
                >
                  <div className="w-10 h-10 flex items-center justify-center text-on-surface-variant group-hover:text-primary transition-colors">
                    {cat.icon ? (
                      <LucideIcon name={cat.icon} size={28} />
                    ) : (
                      <Icon name="category" size={28} />
                    )}
                  </div>
                  <span className="font-label-sm text-label-sm text-primary text-center leading-tight">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Hot Products */}
        {hotProducts.length > 0 && (
          <section className="flex flex-col gap-stack-sm">
            <div className="flex justify-between items-end border-b border-surface-container pb-4">
              <h2 className="font-h2 text-h2 text-primary">推荐集采物资</h2>
              <Link
                to="/search?sortBy=sales"
                className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary flex items-center gap-1 transition-colors"
              >
                查看全部 <Icon name="arrow_forward" size={16} />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-4 lg:gap-x-6 gap-y-10">
              {hotProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}

        {/* New Products */}
        {newProducts.length > 0 && (
          <section className="flex flex-col gap-stack-sm">
            <div className="flex justify-between items-end border-b border-surface-container pb-4">
              <h2 className="font-h2 text-h2 text-primary">新品上架</h2>
              <Link
                to="/search?sortBy=newest"
                className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary flex items-center gap-1 transition-colors"
              >
                查看全部 <Icon name="arrow_forward" size={16} />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-4 lg:gap-x-6 gap-y-10">
              {newProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
};

export default Home;
