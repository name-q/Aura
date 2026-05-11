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
   * @param parentCode 父级编码，不传则获取省份列表（level=1）
   */
  getList: async (parentCode?: string): Promise<Region[]> => {
    const params: Record<string, string> = {};
    if (parentCode) {
      params.parentCode = parentCode;
    }
    const res = await api.get('/regions', { params });
    // 响应拦截器已提取 data 字段，res 应该直接是数组
    if (Array.isArray(res)) return res;
    // 兼容处理：如果拦截器未正确提取，尝试从常见包装格式中取出
    if (res && typeof res === 'object') {
      const obj = res as unknown as Record<string, unknown>;
      if (Array.isArray(obj.data)) return obj.data as Region[];
      if (Array.isArray(obj.items)) return obj.items as Region[];
      if (Array.isArray(obj.list)) return obj.list as Region[];
    }
    return [];
  },
};
