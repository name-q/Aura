import request from './request';

export interface LoginParams {
  username: string;
  password: string;
}

export interface UserInfo {
  id: string;
  username: string;
  realName: string | null;
  phone: string | null;
  email: string | null;
  avatar: string | null;
  role: { id: string; name: string; permissions: string[] };
  enterprise: { id: string; name: string; balance?: string } | null;
}

export interface LoginResult {
  token: string;
  user: UserInfo;
}

export function login(params: LoginParams) {
  return request.post<unknown, { data: LoginResult }>('/auth/login', params);
}

export function getCurrentUser() {
  return request.get<unknown, { data: UserInfo }>('/auth/me');
}

export function changePassword(params: { oldPassword: string; newPassword: string }) {
  return request.post('/auth/change-password', params);
}
