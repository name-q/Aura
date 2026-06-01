import request from './request';

export interface FooterCategory {
  id: string;
  name: string;
  sort: number;
  articles: FooterArticle[];
}

export interface FooterArticle {
  id: string;
  categoryId: string;
  title: string;
  slug: string;
  content?: string;
  showInFooter: boolean;
  sort: number;
}

// 分类
export function getFooterCategories() {
  return request.get('/footer/categories');
}

export function createFooterCategory(data: { name: string }) {
  return request.post('/footer/categories', data);
}

export function updateFooterCategory(id: string, data: { name: string }) {
  return request.put(`/footer/categories/${id}`, data);
}

export function deleteFooterCategory(id: string) {
  return request.delete(`/footer/categories/${id}`);
}

export function sortFooterCategories(ids: string[]) {
  return request.put('/footer/categories/sort', { ids });
}

// 文章
export function createFooterArticle(data: {
  categoryId: string;
  title: string;
  slug: string;
  content?: string;
  showInFooter?: boolean;
}) {
  return request.post('/footer/articles', data);
}

export function updateFooterArticle(id: string, data: Partial<{
  title: string;
  slug: string;
  content: string;
  showInFooter: boolean;
  categoryId: string;
}>) {
  return request.put(`/footer/articles/${id}`, data);
}

export function deleteFooterArticle(id: string) {
  return request.delete(`/footer/articles/${id}`);
}

export function sortFooterArticles(ids: string[]) {
  return request.put('/footer/articles/sort', { ids });
}

// 页脚配置（标题/副标题）
export function getFooterConfig() {
  return request.get('/footer/config');
}

export function updateFooterConfig(data: { title: string; subtitle: string }) {
  return request.put('/footer/config', data);
}
