import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auth 路由前缀列表（这些页面不需要 token，不应触发 401 跳转）
const AUTH_ROUTES = ['/login', '/register', '/forgot-password'];

/** 清除登录态（token + zustand 持久化的用户信息），避免两者不一致 */
export function clearAuthStorage(): void {
  localStorage.removeItem('aura_token');
  localStorage.removeItem('aura-user');
}

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('aura_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    const res = response.data;
    // 统一处理后端包装格式 { code: 0, data: ..., message: "success" }
    if (res && typeof res === 'object' && 'code' in res && 'data' in res) {
      return res.data;
    }
    return res;
  },
  (error) => {
    const status = error.response?.status;
    if (status === 401) {
      clearAuthStorage();
      // 如果当前已在 auth 页面，不跳转，避免死循环
      const isAuthPage = AUTH_ROUTES.some((route) =>
        window.location.pathname.startsWith(route)
      );
      if (!isAuthPage) {
        window.location.href = '/login?expired=1';
      }
    }
    // 将 HTTP status 附加到 reject 的 error 对象上，供 getErrorMessage 判断
    const data = error.response?.data || {};
    return Promise.reject({ ...data, _httpStatus: status });
  }
);

/**
 * 从 catch 块的 error 中提取后端返回的错误消息
 * - code=400 (业务错误): 显示后端 message
 * - code=500 (服务器错误): 不暴露技术细节，使用 fallback
 * @param error - catch 块中的 error 对象
 * @param fallback - 兜底文案
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const err = error as { message?: string; code?: number; _httpStatus?: number };
    // 500 错误不暴露后端技术性 message
    if (err._httpStatus === 500 || err.code === 500) {
      return fallback || '请求失败，请稍后重试';
    }
    // 400 等业务错误，显示后端返回的 message
    if (err.message && err.message !== 'ok') {
      return err.message;
    }
  }
  return fallback;
}

export default api;
