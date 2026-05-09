import request from './request';

// ========== 角色管理 ==========
export interface Permission {
  key: string;
  label: string;
  group: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RolePayload {
  name: string;
  description?: string;
  permissions: string[];
}

export const getRoles = () => request.get('/roles');

export const createRole = (data: RolePayload) => request.post('/roles', data);

export const updateRole = (id: string, data: RolePayload) => request.put(`/roles/${id}`, data);

export const deleteRole = (id: string) => request.delete(`/roles/${id}`);

export const getPermissions = () => request.get('/roles/permissions');

// ========== 系统配置 ==========
export interface SystemConfig {
  siteName: string;
  contactPhone: string;
  contactEmail: string;
  address: string;
  shippingFreeThreshold: number;
  shippingFee: number;
  orderAutoCloseMinutes: number;
  orderAutoConfirmDays: number;
  copyright: string;
  icp: string;
}

export const getSettings = () => request.get('/settings');

export const updateSettings = (data: Partial<SystemConfig>) => request.put('/settings', data);
