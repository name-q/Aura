import api from './api';

export interface Region {
  id: string;
  code: string;
  name: string;
  level: number;
  parentCode: string | null;
}

/**
 * 获取所有省份
 */
export async function getProvinces(): Promise<Region[]> {
  const res = await api.get('/regions', { params: { level: 1 } });
  return Array.isArray(res) ? res : [];
}

/**
 * 获取某省下的城市列表
 */
export async function getCities(provinceCode: string): Promise<Region[]> {
  const res = await api.get('/regions', { params: { parentCode: provinceCode } });
  return Array.isArray(res) ? res : [];
}

/**
 * 获取某市下的区县列表
 */
export async function getDistricts(cityCode: string): Promise<Region[]> {
  const res = await api.get('/regions', { params: { parentCode: cityCode } });
  return Array.isArray(res) ? res : [];
}

/**
 * 按关键词搜索地区
 */
export async function searchRegions(keyword: string): Promise<Region[]> {
  const res = await api.get('/regions', { params: { keyword } });
  return Array.isArray(res) ? res : [];
}
