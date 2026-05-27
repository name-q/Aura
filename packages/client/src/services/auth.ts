import api from './api';

export interface LoginParams {
  phone: string;
  password: string;
}

export interface RegisterParams {
  enterpriseName: string;
  contact: string;
  phone: string;
  email: string;
  password: string;
  smsCode?: string;
  licenseImage?: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    phone: string;
    realName: string;
    email: string;
    avatar?: string;
    enterprise: {
      id: string;
      name: string;
      status: string;
    } | null;
  };
}

export const authService = {
  login: async (params: LoginParams): Promise<AuthResponse> => {
    const res = await api.post('/client/auth/login', params);
    return res as unknown as AuthResponse;
  },

  register: async (params: RegisterParams): Promise<AuthResponse> => {
    const res = await api.post('/client/auth/register', params);
    return res as unknown as AuthResponse;
  },

  getProfile: async () => {
    const res = await api.get('/client/auth/profile');
    return res;
  },
};
