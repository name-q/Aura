import React, { useState, useCallback } from 'react';
import { Icon } from './Icon';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

const iconMap: Record<ToastType, string> = {
  success: 'check_circle',
  error: 'error',
  info: 'info',
  warning: 'warning',
};

const colorMap: Record<ToastType, string> = {
  success: 'text-green-600',
  error: 'text-error',
  info: 'text-primary',
  warning: 'text-yellow-600',
};

let addToast: (type: ToastType, message: string) => void;

export const toast = {
  success: (message: string) => addToast?.('success', message),
  error: (message: string) => addToast?.('error', message),
  info: (message: string) => addToast?.('info', message),
  warning: (message: string) => addToast?.('warning', message),
};

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  addToast = useCallback((type: ToastType, message: string) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[200] flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="bg-surface-container-lowest shadow-lg rounded-lg px-4 py-3 flex items-center gap-2 border border-surface-container animate-[slideDown_0.2s_ease-out]"
        >
          <Icon name={iconMap[t.type]} size={20} className={colorMap[t.type]} />
          <span className="font-body-md text-body-md text-on-surface">{t.message}</span>
        </div>
      ))}
    </div>
  );
};
