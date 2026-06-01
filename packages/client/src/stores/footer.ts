import { create } from 'zustand';
import api from '@/services/api';

export interface FooterArticle {
  id: string;
  title: string;
  slug: string;
}

export interface FooterCategory {
  id: string;
  name: string;
  articles: FooterArticle[];
}

interface FooterStore {
  categories: FooterCategory[];
  loaded: boolean;
  loading: boolean;
  fetchFooter: () => Promise<void>;
}

export const useFooterStore = create<FooterStore>((set, get) => ({
  categories: [],
  loaded: false,
  loading: false,
  fetchFooter: async () => {
    if (get().loaded || get().loading) return;
    set({ loading: true });
    try {
      const data: any = await api.get('/client/footer');
      const categories = Array.isArray(data) ? data : (data?.categories || []);
      set({ categories, loaded: true, loading: false });
    } catch {
      set({ loaded: true, loading: false });
    }
  },
}));
