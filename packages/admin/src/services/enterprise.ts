import request from './request';

export interface Enterprise {
  id: string;
  name: string;
  licenseNo?: string;
  licenseImage?: string;
  contact?: string;
  phone?: string;
  address?: string;
  balance: string;
  status: string;
  createdAt: string;
  _count?: { users: number; orders: number };
}

export function getEnterprises(params: any) {
  return request.get('/enterprises', { params });
}

export function getEnterprise(id: string) {
  return request.get(`/enterprises/${id}`);
}

export function createEnterprise(data: any) {
  return request.post('/enterprises', data);
}

export function updateEnterprise(id: string, data: any) {
  return request.put(`/enterprises/${id}`, data);
}

export function auditEnterprise(id: string, action: 'approve' | 'reject') {
  return request.post(`/enterprises/${id}/audit`, { action });
}
