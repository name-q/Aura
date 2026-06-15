import React, { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { ConfigProvider, App as AntApp, Spin } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import AdminLayout from '@/layouts/AdminLayout';
import LoginPage from '@/pages/login';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePermission } from '@/hooks/usePermission';
import request from '@/services/request';

// Lazy load pages
const SetupPage = lazy(() => import('@/pages/setup'));
const DashboardPage = lazy(() => import('@/pages/dashboard'));
const ProductList = lazy(() => import('@/pages/products'));
const ProductForm = lazy(() => import('@/pages/products/ProductForm'));
const CategoryList = lazy(() => import('@/pages/category'));
const InventoryPage = lazy(() => import('@/pages/products/Inventory'));
const OrderList = lazy(() => import('@/pages/orders'));
const OrderDetail = lazy(() => import('@/pages/orders/Detail'));
const EnterpriseList = lazy(() => import('@/pages/enterprises'));
const RechargePage = lazy(() => import('@/pages/finance/Recharge'));
const RecordsPage = lazy(() => import('@/pages/finance/Records'));
const InvoiceList = lazy(() => import('@/pages/invoices'));
const InvoiceDetail = lazy(() => import('@/pages/invoices/Detail'));
const RolesPage = lazy(() => import('@/pages/settings/Roles'));
const ConfigPage = lazy(() => import('@/pages/settings/Config'));
const UsersPage = lazy(() => import('@/pages/settings/Users'));
const CarriersPage = lazy(() => import('@/pages/settings/Carriers'));
const CloudServicesPage = lazy(() => import('@/pages/settings/CloudServices'));
const NotificationList = lazy(() => import('@/pages/notifications'));
const ForbiddenPage = lazy(() => import('@/pages/403'));
const DecorationPage = lazy(() => import('@/pages/decoration'));
const DecorationTemplates = lazy(() => import('@/pages/decoration/templates'));
const DecorationAssets = lazy(() => import('@/pages/decoration/assets'));
const FooterManagement = lazy(() => import('@/pages/decoration/footer'));

// 初始化状态守卫：未初始化时跳转到 /setup
const SetupGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [checking, setChecking] = useState(true);
  const [, setInitialized] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // 如果已经在 setup 页面就不检查
    if (location.pathname === '/setup') {
      setChecking(false);
      return;
    }
    request.get<unknown, { data: { initialized: boolean } }>('/setup/status')
      .then(res => {
        setInitialized(res.data.initialized);
        if (!res.data.initialized) {
          navigate('/setup', { replace: true });
        }
      })
      .catch(() => {
        // 接口异常时假设已初始化，不阻塞正常使用
        setInitialized(true);
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) return <PageLoading />;
  return <>{children}</>;
};

// 登录守卫
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuthStore();
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

// 权限路由守卫
const PermissionRoute: React.FC<{ permission: string; children: React.ReactNode }> = ({
  permission,
  children,
}) => {
  const { hasPermission } = usePermission();
  if (!hasPermission(permission)) return <ForbiddenPage />;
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
          Menu: { itemBorderRadius: 8, subMenuItemBorderRadius: 8, itemSelectedBg: "#111111", itemSelectedColor: "#ffffff" },
          Button: { borderRadius: 8 },
          Card: { borderRadiusLG: 16 },
        },
      }}
    >
      <AntApp>
        <BrowserRouter basename="/admin">
          <Suspense fallback={<PageLoading />}>
            <SetupGuard>
              <Routes>
                <Route path="/setup" element={<SetupPage />} />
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
                  <Route
                    path="products/list"
                    element={<PermissionRoute permission="product:view"><ProductList /></PermissionRoute>}
                  />
                  <Route
                    path="products/create"
                    element={<PermissionRoute permission="product:create"><ProductForm /></PermissionRoute>}
                  />
                  <Route
                    path="products/edit/:id"
                    element={<PermissionRoute permission="product:edit"><ProductForm /></PermissionRoute>}
                  />
                  <Route
                    path="products/categories"
                    element={<PermissionRoute permission="category:view"><CategoryList /></PermissionRoute>}
                  />
                  <Route
                    path="products/inventory"
                    element={<PermissionRoute permission="inventory:view"><InventoryPage /></PermissionRoute>}
                  />
                  <Route
                    path="orders"
                    element={<PermissionRoute permission="order:view"><OrderList /></PermissionRoute>}
                  />
                  <Route
                    path="orders/:id"
                    element={<PermissionRoute permission="order:view"><OrderDetail /></PermissionRoute>}
                  />
                  <Route
                    path="enterprises"
                    element={<PermissionRoute permission="enterprise:view"><EnterpriseList /></PermissionRoute>}
                  />
                  <Route
                    path="finance/recharge"
                    element={<PermissionRoute permission="finance:recharge"><RechargePage /></PermissionRoute>}
                  />
                  <Route
                    path="finance/records"
                    element={<PermissionRoute permission="finance:recharge"><RecordsPage /></PermissionRoute>}
                  />
                  <Route
                    path="invoices"
                    element={<PermissionRoute permission="invoice:view"><InvoiceList /></PermissionRoute>}
                  />
                  <Route
                    path="invoices/:id"
                    element={<PermissionRoute permission="invoice:view"><InvoiceDetail /></PermissionRoute>}
                  />
                  <Route path="notifications" element={<NotificationList />} />
                  <Route path="decoration/home" element={<PermissionRoute permission="decoration:view"><DecorationPage /></PermissionRoute>} />
                  <Route path="decoration/templates" element={<PermissionRoute permission="decoration:view"><DecorationTemplates /></PermissionRoute>} />
                  <Route path="decoration/assets" element={<PermissionRoute permission="decoration:view"><DecorationAssets /></PermissionRoute>} />
                  <Route path="decoration/footer" element={<PermissionRoute permission="decoration:view"><FooterManagement /></PermissionRoute>} />
                  <Route
                    path="settings/general"
                    element={<PermissionRoute permission="system:config"><ConfigPage /></PermissionRoute>}
                  />
                  <Route
                    path="settings/roles"
                    element={<PermissionRoute permission="system:role"><RolesPage /></PermissionRoute>}
                  />
                  <Route
                    path="settings/users"
                    element={<PermissionRoute permission="system:user"><UsersPage /></PermissionRoute>}
                  />
                  <Route
                    path="settings/carriers"
                    element={<PermissionRoute permission="system:config"><CarriersPage /></PermissionRoute>}
                  />
                  <Route
                    path="settings/cloud-services"
                    element={<PermissionRoute permission="system:config"><CloudServicesPage /></PermissionRoute>}
                  />
                  <Route path="403" element={<ForbiddenPage />} />
                </Route>
              </Routes>
            </SetupGuard>
          </Suspense>
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  );
};

export default App;
