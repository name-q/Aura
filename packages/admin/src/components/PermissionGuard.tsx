import React from 'react';
import { usePermission } from '@/hooks/usePermission';

interface PermissionGuardProps {
  /** 单个权限码或权限码数组（数组时满足任一即可） */
  permission: string | string[];
  /** 有权限时渲染的内容 */
  children: React.ReactNode;
  /** 无权限时的替代内容，默认不渲染 */
  fallback?: React.ReactNode;
}

/**
 * 权限守卫组件
 * 用于包裹需要权限控制的 UI 元素（按钮、操作区域等）
 */
const PermissionGuard: React.FC<PermissionGuardProps> = ({ permission, children, fallback = null }) => {
  const { hasPermission, hasAnyPermission } = usePermission();

  const hasAccess = Array.isArray(permission)
    ? hasAnyPermission(...permission)
    : hasPermission(permission);

  if (!hasAccess) return <>{fallback}</>;

  return <>{children}</>;
};

export default PermissionGuard;
