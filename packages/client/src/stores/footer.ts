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
  title: string;
  subtitle: string;
  categories: FooterCategory[];
  loaded: boolean;
  loading: boolean;
  fetchFooter: () => Promise<void>;
}

export const useFooterStore = create<FooterStore>((set, get) => ({
  title: '',
  subtitle: '',
  categories: [],
  loaded: false,
  loading: false,
  fetchFooter: async () => {
    if (get().loaded || get().loading) return;
    set({ loading: true });
    try {
      const data: any = await api.get('/client/footer');
      // New format: { title, subtitle, categories }
      if (data && data.categories) {
        set({
          title: data.title || '',
          subtitle: data.subtitle || '',
          categories: data.categories,
          loaded: true,
          loading: false,
        });
      } else {
        // Fallback for old format (array)
        const categories = Array.isArray(data) ? data : [];
        set({ categories, loaded: true, loading: false });
      }
    } catch {
      set({ loaded: true, loading: false });
    }
  },
}));
