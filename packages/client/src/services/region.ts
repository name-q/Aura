import api from './api';

export interface Region {
  id: string;
  code: string;
  name: string;
  level: number;
  parentCode: string | null;
}

export const regionService = {
  /**
   * 获取区域列表
   * @param parentCode 父级编码，不传则获取省份列表
   */
  getList: async (parentCode?: string): Promise<Region[]> => {
    const params: Record<string, string> = {};
    if (parentCode) {
      params.parentCode = parentCode;
    }
    const res = await api.get('/regions', { params });
    if (Array.isArray(res)) return res;
    if (res && typeof res === 'object') {
      const obj = res as unknown as Record<string, unknown>;
      if (Array.isArray(obj.data)) return obj.data;
      if (Array.isArray(obj.items)) return obj.items;
    }
    return [];
  },
};
