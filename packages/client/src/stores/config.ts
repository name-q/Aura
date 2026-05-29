import { create } from 'zustand';
import api from '@/services/api';

interface SiteConfig {
  siteName: string;
  shippingFee: number;
  shippingFreeThreshold: number;
  copyright: string;
  icp: string;
  contactPhone: string;
  contactEmail: string;
  logo: string;
}

interface ConfigStore {
  config: SiteConfig;
  loaded: boolean;
  fetchConfig: () => Promise<void>;
}

const defaultConfig: SiteConfig = {
  siteName: 'Aura灵光',
  shippingFee: 0,
  shippingFreeThreshold: 99,
  copyright: '© 2025 Aura 灵光',
  icp: '',
  contactPhone: '',
  contactEmail: '',
  logo: '',
};

export const useConfigStore = create<ConfigStore>((set) => ({
  config: defaultConfig,
  loaded: false,
  fetchConfig: async () => {
    try {
      const data: any = await api.get('/client/config');
      set({
        config: {
          siteName: data.siteName || defaultConfig.siteName,
          shippingFee: Number(data.shippingFee) || 0,
          shippingFreeThreshold: Number(data.shippingFreeThreshold) || 99,
          copyright: data.copyright || defaultConfig.copyright,
          icp: data.icp || '',
          contactPhone: data.contactPhone || '',
          contactEmail: data.contactEmail || '',
          logo: data['site:logo'] || '',
        },
        loaded: true,
      });
    } catch {
      set({ loaded: true });
    }
  },
}));
