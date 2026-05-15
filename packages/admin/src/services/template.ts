import request from './request';

export interface HomeTemplate {
  id: string;
  name: string;
  description?: string;
  thumbnail?: string;
  modules: any[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// 模板列表
export function getTemplates(params?: { page?: number; pageSize?: number; keyword?: string }) {
  return request.get('/templates', { params });
}

// 模板详情
export function getTemplate(id: string) {
  return request.get(`/templates/${id}`);
}

// 创建模板
export function createTemplate(data: { name: string; description?: string; thumbnail?: string; modules: any[] }) {
  return request.post('/templates', data);
}

// 更新模板
export function updateTemplate(id: string, data: { name?: string; description?: string; thumbnail?: string }) {
  return request.put(`/templates/${id}`, data);
}

// 删除模板
export function deleteTemplate(id: string) {
  return request.delete(`/templates/${id}`);
}

// 应用模板
export function applyTemplate(id: string) {
  return request.post(`/templates/${id}/apply`);
}

// 复制模板
export function duplicateTemplate(id: string) {
  return request.post(`/templates/${id}/duplicate`);
}

// 校验页面配置引用完整性
export function validatePageConfig(id: string) {
  return request.post(`/page-configs/${id}/validate`);
}
