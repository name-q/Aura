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
  isSystem?: boolean;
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

export interface FinanceConfig {
  bankAccountName: string;
  bankName: string;
  bankAccountNo: string;
  billingDay: number;
  initialCredit: number;
}

export const getSettings = () => request.get('/settings');

export const updateSettings = (data: Partial<SystemConfig>) => {
  // 后端期望 {items: [{key, value}, ...]} 格式
  const items = Object.entries(data)
    .filter(([_, value]) => value !== undefined && value !== null)
    .map(([key, value]) => ({ key, value: String(value) }));
  return request.put('/settings', { items });
};

/** 更新财务配置（带 group 字段） */
export const updateFinanceSettings = (data: Partial<FinanceConfig>) => {
  const items = Object.entries(data)
    .filter(([_, value]) => value !== undefined && value !== null)
    .map(([key, value]) => ({ key, value: String(value), group: 'finance' }));
  return request.put('/settings', { items });
};

// ========== 用户管理 ==========
export interface UserInfo {
  id: string;
  username: string;
  realName?: string;
  phone?: string;
  email?: string;
  avatar?: string;
  roleId: string;
  role?: { id: string; name: string };
  status: 'ACTIVE' | 'DISABLED' | 'PENDING';
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserPayload {
  username: string;
  password?: string;
  realName?: string;
  phone?: string;
  email?: string;
  roleId: string;
  status?: string;
}

export const getUsers = (params?: { page?: number; pageSize?: number; keyword?: string }) =>
  request.get('/users', { params });

export const createUser = (data: UserPayload) => request.post('/users', data);

export const updateUser = (id: string, data: Partial<UserPayload>) => request.put(`/users/${id}`, data);

export const deleteUser = (id: string) => request.delete(`/users/${id}`);
