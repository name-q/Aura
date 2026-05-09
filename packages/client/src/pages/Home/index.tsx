import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Carousel, Spin } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';
import ProductCard from '@/components/ProductCard';
import { productService } from '@/services/product';
import type { Banner, Category, Product } from '@/types';
import './index.less';

const Home: React.FC = () => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [hotProducts, setHotProducts] = useState<Product[]>([]);
  const [newProducts, setNewProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [bannersData, categoriesData, hotData, newData] = await Promise.all([
          productService.getBanners(),
          productService.getCategories(),
          productService.getHotProducts(),
          productService.getNewProducts(),
        ]);
        setBanners(bannersData);
        setCategories(categoriesData);
        setHotProducts(hotData);
        setNewProducts(newData);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="page-loading">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="home-page">
      {/* Hero Banner */}
      <section className="hero-section">
        <Carousel autoplay autoplaySpeed={5000} effect="fade" dots={{ className: 'hero-dots' }}>
          {banners.map((banner) => (
            <div key={banner.id}>
              <Link to={banner.link || '/'} className="hero-slide">
                <img src={banner.image} alt={banner.title} />
                <div className="hero-overlay">
                  <div className="hero-content">
                    <h1>{banner.title}</h1>
                    <p>{banner.subtitle}</p>
                    <span className="hero-cta">
                      立即探索 <ArrowRightOutlined />
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </Carousel>
      </section>

      {/* Categories */}
      <section className="section categories-section">
        <div className="section-container">
          <div className="section-header">
            <h2>探索分类</h2>
            <p>发现你感兴趣的品类</p>
          </div>
          <div className="categories-grid">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/search?categoryId=${cat.id}`}
                className="category-item"
              >
                <span className="category-icon">{cat.icon}</span>
                <span className="category-name">{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Hot Products */}
      <section className="section products-section">
        <div className="section-container">
          <div className="section-header">
            <div>
              <h2>热门好物</h2>
              <p>大家都在买的人气单品</p>
            </div>
            <Link to="/search?sortBy=sales" className="section-more">
              查看全部 <ArrowRightOutlined />
            </Link>
          </div>
          <div className="products-grid">
            {hotProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* New Products */}
      <section className="section products-section">
        <div className="section-container">
          <div className="section-header">
            <div>
              <h2>新品上架</h2>
              <p>最新到货，抢先体验</p>
            </div>
            <Link to="/search?sortBy=newest" className="section-more">
              查看全部 <ArrowRightOutlined />
            </Link>
          </div>
          <div className="products-grid">
            {newProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Brand Story Banner */}
      <section className="section brand-section">
        <div className="section-container">
          <div className="brand-banner">
            <div className="brand-content">
              <h2>灵感源于生活</h2>
              <p>
                Aura 灵光商城致力于为您发现世界各地的优质好物。
                我们相信，好的设计能够点亮日常生活中的每一个瞬间。
              </p>
              <Link to="/about" className="brand-cta">
                了解更多 <ArrowRightOutlined />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
