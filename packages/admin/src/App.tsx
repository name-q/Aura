import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, App as AntApp } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import AdminLayout from '@/layouts/AdminLayout';
import LoginPage from '@/pages/login';
import DashboardPage from '@/pages/dashboard';
import { useAuthStore } from '@/stores/useAuthStore';

// 路由守卫
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuthStore();
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#111111',
          borderRadius: 8,
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          colorBgContainer: '#ffffff',
          colorBorder: '#E5E5E5',
          colorBgLayout: '#F5F5F7',
        },
        components: {
          Menu: {
            itemBorderRadius: 8,
            subMenuItemBorderRadius: 8,
          },
          Button: {
            borderRadius: 8,
          },
          Card: {
            borderRadiusLG: 16,
          },
        },
      }}
    >
      <AntApp>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              {/* 后续页面路由 */}
              <Route path="products/list" element={<div>商品列表 - 开发中</div>} />
              <Route path="products/categories" element={<div>分类管理 - 开发中</div>} />
              <Route path="products/inventory" element={<div>库存管理 - 开发中</div>} />
              <Route path="orders" element={<div>订单管理 - 开发中</div>} />
              <Route path="enterprises" element={<div>企业客户 - 开发中</div>} />
              <Route path="finance/recharge" element={<div>充值审核 - 开发中</div>} />
              <Route path="finance/records" element={<div>资金流水 - 开发中</div>} />
              <Route path="invoices" element={<div>发票管理 - 开发中</div>} />
              <Route path="settings/general" element={<div>基础设置 - 开发中</div>} />
              <Route path="settings/roles" element={<div>角色权限 - 开发中</div>} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  );
};

export default App;
