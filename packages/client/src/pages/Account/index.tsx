import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../../components/layout/Sidebar';

const AccountLayout: React.FC = () => {
  return (
    <div className="max-w-[1280px] mx-auto px-6 py-stack-md">
      <div className="flex flex-col md:flex-row gap-gutter">
        <Sidebar />
        <main className="flex-grow flex flex-col gap-stack-md">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AccountLayout;
