import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Footer } from './Footer';

const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-surface-container-lowest text-on-surface antialiased">
      {/* 简洁 Logo 头部 */}
      <header className="flex justify-center items-center py-6">
        <Link to="/" className="flex items-center">
          <img
            src="/logo_218x218.png"
            alt="Aura 灵光"
            className="h-10 w-auto object-contain"
          />
        </Link>
      </header>

      <Outlet />

      <Footer variant="simple" />
    </div>
  );
};

export default AuthLayout;
