import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';

const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-surface-container-lowest text-on-surface antialiased">
      <Header />
      <Outlet />
      <Footer variant="simple" />
    </div>
  );
};

export default AuthLayout;
