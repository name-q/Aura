import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ToastContainer } from './components/ui/Toast';
import router from './router';
import './styles/global.css';

/**
 * React.StrictMode 在开发模式下会故意双渲染组件（mount → unmount → mount），
 * 导致 useEffect 和接口调用执行两次。这是 React 18 的预期行为，用于帮助发现副作用问题。
 * 生产构建（pnpm build）不会有此问题，接口只会调用一次。
 * 参考: https://react.dev/reference/react/StrictMode#fixing-bugs-found-by-double-rendering-in-development
 */
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HelmetProvider>
      <RouterProvider router={router} />
      <ToastContainer />
    </HelmetProvider>
  </React.StrictMode>
);
