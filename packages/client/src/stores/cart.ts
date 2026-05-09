import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem } from '@/types';

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'id' | 'checked'>) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  toggleCheck: (id: string) => void;
  toggleCheckAll: (checked: boolean) => void;
  clearCart: () => void;
  totalCount: () => number;
  totalPrice: () => number;
  checkedItems: () => CartItem[];
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) => {
        set((state) => {
          const items = Array.isArray(state.items) ? state.items : [];
          const existing = items.find(
            (i) => i.productId === item.productId && i.skuId === item.skuId
          );
          if (existing) {
            return {
              items: items.map((i) =>
                i.id === existing.id
                  ? { ...i, quantity: Math.min(i.quantity + (item.quantity || 1), i.stock || 999) }
                  : i
              ),
            };
          }
          return {
            items: [...items, { ...item, id: `cart-${Date.now()}`, checked: true }],
          };
        });
      },

      removeItem: (id) => {
        set((state) => ({
          items: (Array.isArray(state.items) ? state.items : []).filter((i) => i.id !== id),
        }));
      },

      updateQuantity: (id, quantity) => {
        set((state) => ({
          items: (Array.isArray(state.items) ? state.items : []).map((i) =>
            i.id === id ? { ...i, quantity: Math.max(1, quantity) } : i
          ),
        }));
      },

      toggleCheck: (id) => {
        set((state) => ({
          items: (Array.isArray(state.items) ? state.items : []).map((i) =>
            i.id === id ? { ...i, checked: !i.checked } : i
          ),
        }));
      },

      toggleCheckAll: (checked) => {
        set((state) => ({
          items: (Array.isArray(state.items) ? state.items : []).map((i) => ({ ...i, checked })),
        }));
      },

      clearCart: () => set({ items: [] }),

      totalCount: () => {
        const items = get().items;
        return (Array.isArray(items) ? items : []).reduce((sum, i) => sum + (i.quantity || 0), 0);
      },

      totalPrice: () => {
        const items = get().items;
        return (Array.isArray(items) ? items : [])
          .filter((i) => i.checked)
          .reduce((sum, i) => sum + (i.price ?? 0) * (i.quantity || 0), 0);
      },

      checkedItems: () => {
        const items = get().items;
        return (Array.isArray(items) ? items : []).filter((i) => i.checked);
      },
    }),
    {
      name: 'aura-cart',
      // 从 localStorage 恢复时校验数据格式
      onRehydrateStorage: () => (state) => {
        if (state && !Array.isArray(state.items)) {
          state.items = [];
        }
      },
    }
  )
);
