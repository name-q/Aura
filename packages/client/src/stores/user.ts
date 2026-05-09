import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';

interface UserState {
  user: User | null;
  token: string | null;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  logout: () => void;
  isLoggedIn: () => boolean;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: {
        id: 'user-1',
        username: 'zhangsan',
        nickname: '张三',
        avatar: '',
        phone: '138****8888',
        email: 'zhangsan@company.com',
        company: '深圳市灵光科技有限公司',
        companyAddress: '深圳市南山区科技园南区',
        contactName: '张三',
        contactPhone: '13888888888',
      },
      token: 'mock-token',

      setUser: (user) => set({ user }),
      setToken: (token) => {
        localStorage.setItem('aura_token', token);
        set({ token });
      },
      logout: () => {
        localStorage.removeItem('aura_token');
        set({ user: null, token: null });
      },
      isLoggedIn: () => !!get().token,
    }),
    { name: 'aura-user' }
  )
);
