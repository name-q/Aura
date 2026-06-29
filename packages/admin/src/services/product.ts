import request from './request';

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  brand?: string;
  description?: string;
  detail?: string;
  status: 'DRAFT' | 'ON_SALE' | 'OFF_SALE';
  sort: number;
  salesCount: number;
  sourceUrl?: string;
  sourcePlatform?: string;
  imageTransferStatus?: string;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string };
  skus: ProductSku[];
  images: ProductImage[];
}

export interface ProductSku {
  id: string;
  productId: string;
  specs: Record<string, string>;
  price: number;
  stock: number;
  image?: string;
  barcode?: string;
  status: boolean;
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  sort: number;
  type: 'MAIN' | 'DETAIL' | 'SKU';
}

export interface ProductListParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
  categoryId?: string;
  status?: string;
  imageTransferStatus?: string;
  sourcePlatform?: string;
}

export function getProducts(params: ProductListParams) {
  return request.get('/products', { params });
}

export function getProduct(id: string) {
  return request.get(`/products/${id}`);
}

export function createProduct(data: any) {
  return request.post('/products', data);
}

export function updateProduct(id: string, data: any) {
  return request.put(`/products/${id}`, data);
}

export function deleteProduct(id: string) {
  return request.delete(`/products/${id}`);
}

export function batchUpdateStatus(ids: string[], status: string) {
  return request.post('/products/batch-status', { ids, status });
}

// 分类
export interface Category {
  id: string;
  name: string;
  parentId?: string;
  icon?: string;
  image?: string;
  sort: number;
  status: boolean;
  children?: Category[];
  _count?: { products: number; children: number };
}

export function getCategories() {
  return request.get('/categories');
}

export function getCategoryTree() {
  return request.get('/categories/tree');
}

export function createCategory(data: any) {
  return request.post('/categories', data);
}

export function updateCategory(id: string, data: any) {
  return request.put(`/categories/${id}`, data);
}

export function deleteCategory(id: string) {
  return request.delete(`/categories/${id}`);
}

export function reorderCategories(items: { id: string; sort: number }[]) {
  return request.put('/categories/batch/reorder', { items });
}

// 上传
export function uploadImage(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  return request.post('/upload/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

export function deleteImage(url: string) {
  return request.delete('/upload/image', { data: { url } });
}

// 重试图片转存
export function retryImageTransfer(id: string) {
  return request.post(`/products/${id}/retry-transfer`);
}
