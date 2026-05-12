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
    if (error.response?.status === 401) {
      localStorage.removeItem('aura_token');
      // 如果当前已在 auth 页面，不跳转，避免死循环
      const isAuthPage = AUTH_ROUTES.some((route) =>
        window.location.pathname.startsWith(route)
      );
      if (!isAuthPage) {
        window.location.href = '/login?expired=1';
      }
    }
    return Promise.reject(error.response?.data || error);
  }
);

/**
 * 从 catch 块的 error 中提取后端返回的错误消息
 * 后端格式: { code: 400, data: null, message: "具体错误原因" }
 * @param error - catch 块中的 error 对象
 * @param fallback - 后端未返回 message 时的兜底文案
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const msg = (error as { message?: string }).message;
    if (msg && msg !== 'ok') return msg;
  }
  return fallback;
}

export default api;
