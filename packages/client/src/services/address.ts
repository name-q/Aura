import api from './api';
import type { Address } from '@/types';

export interface AddressParams {
  name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  provinceCode?: string;
  cityCode?: string;
  districtCode?: string;
  detail: string;
  isDefault?: boolean;
}

/**
 * 安全提取数组数据
 */
function ensureArray<T>(res: unknown): T[] {
  if (Array.isArray(res)) return res;
  if (res && typeof res === 'object') {
    const obj = res as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data;
    if (Array.isArray(obj.items)) return obj.items;
  }
  return [];
}

export const addressService = {
  /** 获取地址列表 */
  getList: async (): Promise<Address[]> => {
    const res = await api.get('/client/addresses');
    return ensureArray<Address>(res);
  },

  /** 新增地址 */
  create: async (params: AddressParams): Promise<Address> => {
    const res = await api.post('/client/addresses', params);
    return res as unknown as Address;
  },

  /** 编辑地址 */
  update: async (id: string, params: AddressParams): Promise<Address> => {
    const res = await api.put(`/client/addresses/${id}`, params);
    return res as unknown as Address;
  },

  /** 删除地址 */
  remove: async (id: string): Promise<void> => {
    await api.delete(`/client/addresses/${id}`);
  },

  /** 设为默认地址 */
  setDefault: async (id: string): Promise<Address> => {
    const res = await api.put(`/client/addresses/${id}/default`);
    return res as unknown as Address;
  },

  /** 批量更新排序（传入排序后的id数组） */
  reorder: async (ids: string[]): Promise<Address[]> => {
    const res = await api.put('/client/addresses/reorder', { ids });
    return ensureArray<Address>(res);
  },
};
