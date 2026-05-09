import { createBrowserRouter } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import AuthLayout from '../components/layout/AuthLayout';
import MainLayout from '../layouts/MainLayout';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';

const Home = lazy(() => import('../pages/Home'));
const Search = lazy(() => import('../pages/Search'));
const ProductDetail = lazy(() => import('../pages/ProductDetail'));
const Cart = lazy(() => import('../pages/Cart'));
const Checkout = lazy(() => import('../pages/Checkout'));
const Account = lazy(() => import('../pages/Account'));
const AccountDashboard = lazy(() => import('../pages/Account/Dashboard'));
const Profile = lazy(() => import('../pages/Account/Profile'));
const Address = lazy(() => import('../pages/Account/Address'));
const Fund = lazy(() => import('../pages/Account/Fund'));
const Recharge = lazy(() => import('../pages/Account/Recharge'));
const RechargeRecords = lazy(() => import('../pages/Account/RechargeRecords'));
const OrderDetail = lazy(() => import('../pages/Order/Detail'));
const Purchase = lazy(() => import('../pages/Purchase'));
const AIGuide = lazy(() => import('../pages/AIGuide'));
const Orders = lazy(() => import('../pages/Account/Orders'));

const Loading = () => (
  <div className="flex justify-center items-center min-h-[60vh]">
    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const withSuspense = (Component: React.LazyExoticComponent<React.ComponentType>) => (
  <Suspense fallback={<Loading />}>
    <Component />
  </Suspense>
);

const router = createBrowserRouter([
  // Auth pages with minimal layout
  {
    path: '/',
    element: <AuthLayout />,
    children: [
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },
      { path: 'forgot-password', element: <ForgotPassword /> },
    ],
  },
  // Main app pages with full layout
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: withSuspense(Home) },
      { path: 'search', element: withSuspense(Search) },
      { path: 'product/:id', element: withSuspense(ProductDetail) },
      { path: 'cart', element: withSuspense(Cart) },
      { path: 'checkout', element: withSuspense(Checkout) },
      { path: 'purchase', element: withSuspense(Purchase) },
      { path: 'ai-guide', element: withSuspense(AIGuide) },
      {
        path: 'account',
        element: withSuspense(Account),
        children: [
          { index: true, element: withSuspense(AccountDashboard) },
          { path: 'profile', element: withSuspense(Profile) },
          { path: 'address', element: withSuspense(Address) },
          { path: 'fund', element: withSuspense(Fund) },
          { path: 'recharge', element: withSuspense(Recharge) },
          { path: 'recharge-records', element: withSuspense(RechargeRecords) },
          { path: 'orders', element: withSuspense(Orders) },
          { path: 'invoice', element: <div className="p-10 text-on-surface-variant">发票管理开发中...</div> },
          { path: 'security', element: <div className="p-10 text-on-surface-variant">账户安全开发中...</div> },
        ],
      },
      { path: 'order/detail/:id', element: withSuspense(OrderDetail) },
    ],
  },
]);

export default router;
