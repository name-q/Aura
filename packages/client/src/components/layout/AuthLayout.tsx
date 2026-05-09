import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import styles from './AuthLayout.module.less';

const AuthLayout: React.FC = () => {
  return (
    <div className={styles.layout}>
      <Navbar />
      <Outlet />
      <Footer />
    </div>
  );
};

export default AuthLayout;
