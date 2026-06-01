import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Footer } from './Footer';
import { useConfigStore } from '@/stores/config';

const AuthLayout: React.FC = () => {
  const logo = useConfigStore((s) => s.config.logo);
  const siteName = useConfigStore((s) => s.config.siteName);

  return (
    <div className="min-h-screen flex flex-col bg-surface-container-lowest text-on-surface antialiased">
      {/* 简洁 Logo 头部 */}
      <header className="flex justify-center items-center py-6">
        <Link to="/" className="flex items-center">
          <img
            src={logo || '/logo_218x218.png'}
            alt={siteName}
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
