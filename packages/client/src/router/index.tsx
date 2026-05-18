import { createBrowserRouter } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import AuthLayout from '../components/layout/AuthLayout';
import MainLayout from '../layouts/MainLayout';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';

const Home = lazy(() => import('../pages/Home'));
const Categories = lazy(() => import('../pages/Categories'));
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
const Orders = lazy(() => import('../pages/Account/Orders'));
const Invoice = lazy(() => import('../pages/Account/Invoice'));
const InvoiceApply = lazy(() => import('../pages/Account/Invoice/Apply'));
const InvoiceDetail = lazy(() => import('../pages/Account/Invoice/Detail'));
const Security = lazy(() => import('../pages/Account/Security'));
const Company = lazy(() => import('../pages/Account/Company'));
const OrderDetail = lazy(() => import('../pages/Order/Detail'));
const Purchase = lazy(() => import('../pages/Purchase'));
const AiGuide = lazy(() => import('../pages/AiGuide'));
const StaticPage = lazy(() => import('../pages/Static'));
const Notification = lazy(() => import('../pages/Notification'));
const Preview = lazy(() => import('../pages/Preview'));
const PaymentSuccess = lazy(() => import('../pages/Payment/Success'));
const PaymentFailed = lazy(() => import('../pages/Payment/Failed'));
const PaymentPending = lazy(() => import('../pages/Payment/Pending'));
const UploadVoucher = lazy(() => import('../pages/Payment/UploadVoucher'));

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
  // Preview page - standalone, no layout (for admin iframe embedding)
  {
    path: '/preview/product',
    element: withSuspense(Preview),
  },
  // Payment status pages - standalone, no layout (transactional screens)
  {
    path: '/payment/success',
    element: withSuspense(PaymentSuccess),
  },
  {
    path: '/payment/failed',
    element: withSuspense(PaymentFailed),
  },
  {
    path: '/payment/pending',
    element: withSuspense(PaymentPending),
  },
  {
    path: '/payment/upload-voucher',
    element: withSuspense(UploadVoucher),
  },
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
      { path: 'categories', element: withSuspense(Categories) },
      { path: 'search', element: withSuspense(Search) },
      { path: 'product/:id', element: withSuspense(ProductDetail) },
      { path: 'cart', element: withSuspense(Cart) },
      { path: 'checkout', element: withSuspense(Checkout) },
      { path: 'purchase', element: withSuspense(Purchase) },
      { path: 'ai-guide', element: withSuspense(AiGuide) },
      { path: 'notifications', element: withSuspense(Notification) },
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
          { path: 'invoice', element: withSuspense(Invoice) },
          { path: 'invoice/apply', element: withSuspense(InvoiceApply) },
          { path: 'invoice/:id', element: withSuspense(InvoiceDetail) },
          { path: 'security', element: withSuspense(Security) },
          { path: 'company', element: withSuspense(Company) },
        ],
      },
      { path: 'order/detail/:id', element: withSuspense(OrderDetail) },
      // Static pages (footer links)
      { path: 'privacy', element: withSuspense(StaticPage) },
      { path: 'terms', element: withSuspense(StaticPage) },
      { path: 'about', element: withSuspense(StaticPage) },
      { path: 'careers', element: withSuspense(StaticPage) },
      { path: 'contact', element: withSuspense(StaticPage) },
      { path: 'disclaimer', element: withSuspense(StaticPage) },
      { path: 'support', element: withSuspense(StaticPage) },
      { path: 'logistics', element: withSuspense(StaticPage) },
      { path: 'help/returns', element: withSuspense(StaticPage) },
      { path: 'help/faq', element: withSuspense(StaticPage) },
      { path: 'help/guide', element: withSuspense(StaticPage) },
    ],
  },
]);

export default router;
