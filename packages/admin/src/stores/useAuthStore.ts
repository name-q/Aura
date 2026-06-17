import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserInfo } from '@/services/auth';

interface AuthState {
  token: string | null;
  user: UserInfo | null;
  setAuth: (token: string, user: UserInfo) => void;
  setUser: (user: UserInfo) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => {
        localStorage.setItem('aura_admin_token', token);
        set({ token, user });
      },
      setUser: (user) => set({ user }),
      logout: () => {
        localStorage.removeItem('aura_admin_token');
        set({ token: null, user: null });
      },
    }),
    {
      name: 'aura-auth',
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);
