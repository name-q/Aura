import React from 'react';
import { Link } from 'react-router-dom';
import styles from './Navbar.module.less';

const Navbar: React.FC = () => {
  return (
    <nav className={styles.navbar}>
      <div className={styles.container}>
        <Link to="/" className={styles.brand}>
          Aura (灵光)
        </Link>
        <ul className={styles.navLinks}>
          <li><Link to="/">首页</Link></li>
          <li><Link to="/category">分类</Link></li>
          <li><Link to="/orders">采购单</Link></li>
          <li><Link to="/settlements">结算单</Link></li>
          <li><Link to="/ai">AI 导购</Link></li>
        </ul>
        <div className={styles.actions}>
          <button className={styles.iconBtn} aria-label="搜索">
            <span className="material-symbols-outlined">search</span>
          </button>
          <button className={styles.iconBtn} aria-label="购物车">
            <span className="material-symbols-outlined">shopping_cart</span>
          </button>
          <button className={styles.iconBtn} aria-label="通知">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className={styles.iconBtn} aria-label="账户">
            <span className="material-symbols-outlined">account_circle</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
