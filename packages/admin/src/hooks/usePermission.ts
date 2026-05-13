import { useAuthStore } from '@/stores/useAuthStore';
import { useCallback } from 'react';

/**
 * 权限判断 hook
 * - admin 角色 permissions 包含 '*' 时跳过所有检查
 * - 向后兼容：拥有 finance:invoice 的用户自动拥有所有 invoice:* 权限
 */
export function usePermission() {
  const user = useAuthStore((s) => s.user);
  const permissions = user?.role?.permissions || [];

  const hasPermission = useCallback(
    (code: string): boolean => {
      if (!permissions.length) return false;

      // admin 通配符：拥有 '*' 权限跳过所有检查
      if (permissions.includes('*')) return true;

      // 直接匹配
      if (permissions.includes(code)) return true;

      // 向后兼容：finance:invoice 等同于所有 invoice:* 权限
      if (code.startsWith('invoice:') && permissions.includes('finance:invoice')) {
        return true;
      }

      return false;
    },
    [permissions]
  );

  const hasAnyPermission = useCallback(
    (...codes: string[]): boolean => {
      return codes.some((code) => hasPermission(code));
    },
    [hasPermission]
  );

  return { hasPermission, hasAnyPermission, permissions };
}
