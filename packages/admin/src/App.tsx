import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, App as AntApp, Spin } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import AdminLayout from '@/layouts/AdminLayout';
import LoginPage from '@/pages/login';
import { useAuthStore } from '@/stores/useAuthStore';

// Lazy load pages
const DashboardPage = lazy(() => import('@/pages/dashboard'));
const ProductList = lazy(() => import('@/pages/products'));
const ProductForm = lazy(() => import('@/pages/products/ProductForm'));
const CategoryList = lazy(() => import('@/pages/category'));
const InventoryPage = lazy(() => import('@/pages/products/Inventory'));
const OrderList = lazy(() => import('@/pages/orders'));
const EnterpriseList = lazy(() => import('@/pages/enterprises'));
const RechargePage = lazy(() => import('@/pages/finance/Recharge'));
const RecordsPage = lazy(() => import('@/pages/finance/Records'));
const InvoiceList = lazy(() => import('@/pages/invoices'));
const InvoiceDetail = lazy(() => import('@/pages/invoices/Detail'));
const RolesPage = lazy(() => import('@/pages/settings/Roles'));
const ConfigPage = lazy(() => import('@/pages/settings/Config'));
const UsersPage = lazy(() => import('@/pages/settings/Users'));
const NotificationList = lazy(() => import('@/pages/notifications'));

// 路由守卫
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuthStore();
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const PageLoading = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
    <Spin size="large" />
  </div>
);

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
          Menu: { itemBorderRadius: 8, subMenuItemBorderRadius: 8 },
          Button: { borderRadius: 8 },
          Card: { borderRadiusLG: 16 },
        },
      }}
    >
      <AntApp>
        <BrowserRouter>
          <Suspense fallback={<PageLoading />}>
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
                <Route path="products/list" element={<ProductList />} />
                <Route path="products/create" element={<ProductForm />} />
                <Route path="products/edit/:id" element={<ProductForm />} />
                <Route path="products/categories" element={<CategoryList />} />
                <Route path="products/inventory" element={<InventoryPage />} />
                <Route path="orders" element={<OrderList />} />
                <Route path="enterprises" element={<EnterpriseList />} />
                <Route path="finance/recharge" element={<RechargePage />} />
                <Route path="finance/records" element={<RecordsPage />} />
                <Route path="invoices" element={<InvoiceList />} />
                <Route path="invoices/:id" element={<InvoiceDetail />} />
                <Route path="notifications" element={<NotificationList />} />
                <Route path="settings/general" element={<ConfigPage />} />
                <Route path="settings/roles" element={<RolesPage />} />
                <Route path="settings/users" element={<UsersPage />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  );
};

export default App;
