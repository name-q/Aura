import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import MobileTabBar from '../components/layout/MobileTabBar';

const MainLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-surface-container-lowest text-on-surface antialiased">
      <Header />
      <main className="flex-grow pb-14 md:pb-0">
        <Outlet />
      </main>
      <Footer variant="full" className="hidden md:block" />
      <MobileTabBar />
    </div>
  );
};

export default MainLayout;
