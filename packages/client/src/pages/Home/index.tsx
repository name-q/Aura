import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../../components/ProductCard';
import { Icon } from '../../components/ui/Icon';
import { Button } from '../../components/ui/Button';
import { productService } from '../../services/product';
import type { Product } from '../../types';

const Home: React.FC = () => {
  const [hotProducts, setHotProducts] = useState<Product[]>([]);
  const [newProducts, setNewProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [hotData, newData] = await Promise.all([
          productService.getHotProducts(),
          productService.getNewProducts(),
        ]);
        // 防御性处理：确保设置的值是数组
        setHotProducts(Array.isArray(hotData) ? hotData : []);
        setNewProducts(Array.isArray(newData) ? newData : []);
      } catch {
        setHotProducts([]);
        setNewProducts([]);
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
        {/* Category Highlights (Bento Grid) */}
        <section>
          <h2 className="font-h2 text-h2 text-primary mb-stack-sm">大类精选</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[240px]">
            {/* Large Item */}
            <div className="md:col-span-2 md:row-span-2 bg-surface rounded-lg relative overflow-hidden group cursor-pointer border border-outline-variant/30">
              <img
                alt="高性能生产力终端"
                className="absolute inset-0 w-full h-full object-cover mix-blend-multiply opacity-90 transition-transform duration-700 group-hover:scale-105"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCq3kYB5vyvvWschkOfwhPFT3FTyElxezzhHIaCbWgQTPjl6JRA32w7PJNEtmsY5awV2ddB205umYhx6Twy5MEJAxTGh1USp6_gFvL19MJb0qkfL6xHODuJxcmwJNTmMU2rqWXabuxodmVPiD7xycCQ1NGxbqpiUf0spl9JbIbR-Z9EwZoLfo4V2-xxsjDD8DZTtI9nPFe11YcVBTHzXxPzqmk0mPcuHCfAh2tZA4qJ9pLaPTmGnT1qbA7YUmr9EH4zphlrXOw8D-E"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-surface/80 to-transparent flex flex-col justify-end p-8">
                <span className="font-caption text-caption bg-surface-container-lowest px-2 py-1 inline-block w-max mb-2">
                  核心设备
                </span>
                <h3 className="font-h3 text-h3 text-primary mb-1">高性能生产力终端</h3>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  全新 M 系列芯片，算力跃升
                </p>
              </div>
            </div>
            {/* Small Items */}
            <div className="bg-surface rounded-lg relative overflow-hidden group cursor-pointer border border-outline-variant/30 flex flex-col items-center justify-center p-6">
              <Icon name="headphones" size={48} className="text-on-surface-variant mb-3" />
              <h3 className="font-label-sm text-label-sm text-primary">音频设备</h3>
            </div>
            <div className="bg-surface rounded-lg relative overflow-hidden group cursor-pointer border border-outline-variant/30 flex flex-col items-center justify-center p-6">
              <Icon name="print" size={48} className="text-on-surface-variant mb-3" />
              <h3 className="font-label-sm text-label-sm text-primary">打印方案</h3>
            </div>
          </div>
        </section>

        {/* Product Grid */}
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
