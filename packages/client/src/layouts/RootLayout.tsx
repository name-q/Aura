import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useConfigStore } from '@/stores/config';

/**
 * 根布局：在任何页面渲染前加载站点配置，并把商城名称、Logo 同步到
 * 浏览器标签页（title + favicon）。
 *
 * 站点配置只在这里拉取一次，各页面直接读 store，避免依赖某个组件
 * （此前是 Footer）挂载才触发请求。
 */
const RootLayout: React.FC = () => {
  const { config, loaded, fetchConfig } = useConfigStore();

  useEffect(() => {
    if (!loaded) fetchConfig();
  }, [loaded, fetchConfig]);

  // favicon 跟随后台配置的 Logo，未配置时保留 index.html 里的默认图标
  useEffect(() => {
    if (!config.logo) return;
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) return;
    link.setAttribute('href', config.logo);
    link.removeAttribute('type'); // 让浏览器按响应头判断类型
  }, [config.logo]);

  return (
    <>
      {/*
        配置到位后再接管 title，避免出现 index.html 默认值 → store 兜底值 →
        实际商城名称的两次闪烁。
        defaultTitle：页面未单独声明 title 时使用商城名称
        titleTemplate：页面声明 <title>X</title> 时渲染为「X - 商城名称」
      */}
      {loaded && (
        <Helmet defaultTitle={config.siteName} titleTemplate={`%s - ${config.siteName}`} />
      )}
      <Outlet />
    </>
  );
};

export default RootLayout;
