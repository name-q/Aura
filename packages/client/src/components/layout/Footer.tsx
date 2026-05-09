import React from 'react';
import { Link } from 'react-router-dom';
import styles from './Footer.module.less';

const Footer: React.FC = () => {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.brandSection}>
          <span className={styles.brand}>Aura (灵光)</span>
          <span className={styles.copyright}>© 2024 Aura (灵光). 保留所有权利。</span>
        </div>
        <div className={styles.links}>
          <Link to="/privacy">隐私政策</Link>
          <Link to="/terms">服务条款</Link>
          <Link to="/support">企业支持</Link>
          <Link to="/logistics">全球物流</Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
