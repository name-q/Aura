import { create } from 'zustand';
import type { SearchParams } from '@/types';

interface SearchState {
  params: SearchParams;
  history: string[];
  setParams: (params: Partial<SearchParams>) => void;
  resetParams: () => void;
  addHistory: (keyword: string) => void;
  clearHistory: () => void;
}

const defaultParams: SearchParams = {
  keyword: '',
  categoryId: undefined,
  sortBy: undefined,
  minPrice: undefined,
  maxPrice: undefined,
  page: 1,
  pageSize: 12,
};

export const useSearchStore = create<SearchState>((set) => ({
  params: { ...defaultParams },
  history: JSON.parse(localStorage.getItem('aura-search-history') || '[]'),

  setParams: (newParams) => {
    set((state) => ({
      params: { ...state.params, ...newParams },
    }));
  },

  resetParams: () => set({ params: { ...defaultParams } }),

  addHistory: (keyword) => {
    set((state) => {
      const history = [keyword, ...state.history.filter((h) => h !== keyword)].slice(0, 10);
      localStorage.setItem('aura-search-history', JSON.stringify(history));
      return { history };
    });
  },

  clearHistory: () => {
    localStorage.removeItem('aura-search-history');
    set({ history: [] });
  },
}));
