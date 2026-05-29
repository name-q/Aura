import api from './api';

// ==================== Types ====================

export interface ProfileData {
  id: string;
  phone: string | null;
  email: string | null;
  realName: string | null;
  avatar: string | null;
  enterprise: {
    id: string;
    name: string;
    status: string;
    balance?: string;
    licenseImage?: string | null;
  } | null;
  createdAt: string;
}

export interface UpdateProfileData {
  realName?: string;
  phone?: string;
  email?: string;
  avatar?: string;
}

// ==================== Service ====================

export const profileService = {
  /** 获取当前用户信息 */
  getProfile: async (): Promise<ProfileData | null> => {
    const res: any = await api.get('/client/auth/profile');
    return res ?? null;
  },

  /** 更新用户资料 */
  updateProfile: async (data: UpdateProfileData): Promise<ProfileData | null> => {
    const res: any = await api.put('/client/auth/profile', data);
    return res ?? null;
  },
};
