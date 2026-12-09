import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';
import api from '@/services/api';
import type { AuthResponse, LoginParams, RegisterParams } from '@/services/auth';

interface UserState {
  user: User | null;
  token: string | null;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  login: (params: LoginParams) => Promise<void>;
  register: (params: RegisterParams) => Promise<void>;
  fetchProfile: () => Promise<void>;
  logout: () => void;
  isLoggedIn: () => boolean;
}

function mapAuthUser(data: AuthResponse): { user: User; token: string } {
  return {
    token: data.token,
    user: {
      id: data.user.id,
      username: data.user.phone || '',
      nickname: data.user.realName || '',
      avatar: data.user.avatar || '',
      phone: data.user.phone || '',
      email: data.user.email || '',
      company: data.user.enterprise?.name || '',
    },
  };
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      setUser: (user) => {
        if (user && typeof user === 'object') {
          set({ user });
        }
      },

      setToken: (token) => {
        if (typeof token === 'string' && token.length > 0) {
          localStorage.setItem('aura_token', token);
          set({ token });
        }
      },

      login: async (params: LoginParams) => {
        const res = await api.post('/client/auth/login', params);
        const data = res as unknown as AuthResponse;
        const { user, token } = mapAuthUser(data);
        localStorage.setItem('aura_token', token);
        set({ user, token });
      },

      register: async (params: RegisterParams) => {
        const res = await api.post('/client/auth/register', params);
        const data = res as unknown as AuthResponse;
        const { user, token } = mapAuthUser(data);
        localStorage.setItem('aura_token', token);
        set({ user, token });
      },

      fetchProfile: async () => {
        const res: any = await api.get('/client/auth/profile');
        if (res) {
          const user: User = {
            id: res.id,
            username: res.phone || '',
            nickname: res.realName || '',
            avatar: res.avatar || '',
            phone: res.phone || '',
            email: res.email || '',
            company: res.enterprise?.name || '',
          };
          set({ user });
        }
      },

      logout: () => {
        localStorage.removeItem('aura_token');
        set({ user: null, token: null });
      },

      isLoggedIn: () => !!get().token,
    }),
    {
      name: 'aura-user',
      onRehydrateStorage: () => (state) => {
        if (state) {
          if (state.user && typeof state.user !== 'object') {
            state.user = null;
          }
          if (state.token && typeof state.token !== 'string') {
            state.token = null;
          }
          // aura_token 被清除（如 401）时，同步清掉持久化的登录态
          if (state.token && !localStorage.getItem('aura_token')) {
            state.token = null;
            state.user = null;
          }
        }
      },
    }
  )
);
