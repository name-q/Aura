import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.less';

const Footer: React.FC = () => {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-logo">
              <span className="logo-icon">A</span>
              <span className="logo-text">Aura</span>
            </div>
            <p className="footer-desc">
              灵光商城 — 发现生活中的美好事物。<br />
              精选全球优质好物，为您带来极致购物体验。
            </p>
          </div>

          <div className="footer-links">
            <h4>购物指南</h4>
            <Link to="/help/shipping">配送说明</Link>
            <Link to="/help/returns">退换政策</Link>
            <Link to="/help/payment">支付方式</Link>
            <Link to="/help/faq">常见问题</Link>
          </div>

          <div className="footer-links">
            <h4>关于我们</h4>
            <Link to="/about">品牌故事</Link>
            <Link to="/careers">加入我们</Link>
            <Link to="/contact">联系我们</Link>
            <Link to="/privacy">隐私政策</Link>
          </div>

          <div className="footer-links">
            <h4>客户服务</h4>
            <Link to="/help">帮助中心</Link>
            <Link to="/track">订单追踪</Link>
            <span>客服热线: 400-888-0000</span>
            <span>工作时间: 9:00-21:00</span>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2024 Aura 灵光商城. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
