import { useEffect, useRef, useCallback } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';

export interface SSENotification {
  id: string;
  type: string;
  title: string;
  content: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

interface UseSSEOptions {
  onNotification?: (notification: SSENotification) => void;
  onConnected?: () => void;
  onDisconnected?: () => void;
}

/**
 * Admin SSE Hook
 * 自动建立 SSE 连接，接收实时通知推送
 * 支持自动重连（指数退避）
 */
export function useSSE(options: UseSSEOptions = {}) {
  // options accessed via optionsRef
  const token = useAuthStore((s) => s.token);
  const eventSourceRef = useRef<EventSource | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const connect = useCallback(() => {
    if (!token) return;

    // 关闭已有连接
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    // SSE 不支持自定义 Header，通过 query 传 token
    const url = `/api/sse/admin?token=${encodeURIComponent(token)}`;
    const es = new EventSource(url);
    eventSourceRef.current = es;

    es.addEventListener('connected', () => {
      retryCountRef.current = 0;
      optionsRef.current.onConnected?.();
    });

    es.addEventListener('notification', (event) => {
      try {
        const data = JSON.parse(event.data) as SSENotification;
        optionsRef.current.onNotification?.(data);
      } catch {
        // 解析失败忽略
      }
    });

    es.onerror = () => {
      es.close();
      eventSourceRef.current = null;
      optionsRef.current.onDisconnected?.();

      // 指数退避重连：1s, 2s, 4s, 8s, 最大 30s
      const delay = Math.min(1000 * Math.pow(2, retryCountRef.current), 30000);
      retryCountRef.current++;
      retryTimerRef.current = setTimeout(connect, delay);
    };
  }, [token]);

  useEffect(() => {
    connect();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [connect]);

  return {
    disconnect: () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    },
  };
}
