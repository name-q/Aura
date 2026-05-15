import request from './request';

// ==================== 素材 ====================

export interface AssetItem {
  id: string;
  name: string;
  url: string;
  ossKey: string;
  folderId: string | null;
  size: number;
  mimeType: string;
  createdAt: string;
  updatedAt: string;
  folder?: { id: string; name: string } | null;
}

export interface AssetFolder {
  id: string;
  name: string;
  parentId: string | null;
  sort: number;
  createdAt: string;
  children?: AssetFolder[];
  _count?: { assets: number };
}

export interface AssetListParams {
  page?: number;
  pageSize?: number;
  folderId?: string;
  keyword?: string;
  mimeType?: string;
}

// 获取素材列表
export function getAssets(params: AssetListParams) {
  return request.get('/admin/assets', { params });
}

// 上传素材
export function uploadAsset(file: File, folderId?: string | null) {
  const formData = new FormData();
  formData.append('file', file);
  if (folderId) {
    formData.append('folderId', folderId);
  }
  return request.post('/admin/assets/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

// 批量上传
export function uploadAssetBatch(files: File[], folderId?: string | null) {
  const formData = new FormData();
  files.forEach((f) => formData.append('files', f));
  if (folderId) {
    formData.append('folderId', folderId);
  }
  return request.post('/admin/assets/upload/batch', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

// 删除素材
export function deleteAsset(id: string) {
  return request.delete(`/admin/assets/${id}`);
}

// 批量删除
export function deleteAssetBatch(ids: string[]) {
  return request.post('/admin/assets/batch/delete', { ids });
}

// 移动素材
export function moveAsset(id: string, folderId: string | null) {
  return request.put(`/admin/assets/${id}/move`, { folderId });
}

// ==================== 文件夹 ====================

// 获取文件夹树
export function getAssetFolders() {
  return request.get('/admin/assets/folders');
}

// 创建文件夹
export function createAssetFolder(data: { name: string; parentId?: string | null }) {
  return request.post('/admin/assets/folders', data);
}

// 重命名文件夹
export function renameAssetFolder(id: string, name: string) {
  return request.put(`/admin/assets/folders/${id}`, { name });
}

// 删除文件夹
export function deleteAssetFolder(id: string) {
  return request.delete(`/admin/assets/folders/${id}`);
}
