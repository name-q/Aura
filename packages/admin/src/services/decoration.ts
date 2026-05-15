import request from './request';
import type { DecorationModule } from '@/pages/decoration/types';

export function getPageConfigs() {
  return request.get('/admin/page-configs');
}

export function getPageConfig(id: string) {
  return request.get(`/admin/page-configs/${id}`);
}

export function createPageConfig(data: { name: string; modules: DecorationModule[] }) {
  return request.post('/admin/page-configs', data);
}

export function updatePageConfig(id: string, data: { name?: string; modules?: DecorationModule[] }) {
  return request.put(`/admin/page-configs/${id}`, data);
}

export function publishPageConfig(id: string) {
  return request.post(`/admin/page-configs/${id}/publish`);
}

export function getPageVersions(id: string) {
  return request.get(`/admin/page-configs/${id}/versions`);
}

export function restoreVersion(id: string, versionId: string) {
  return request.post(`/admin/page-configs/${id}/versions/${versionId}/restore`);
}

// 获取分类列表（用于选择器）
export function getCategories() {
  return request.get('/admin/categories');
}

// 获取商品列表（用于手动选择）
export function getProductList(params?: { keyword?: string; page?: number; pageSize?: number }) {
  return request.get('/products', { params });
}
