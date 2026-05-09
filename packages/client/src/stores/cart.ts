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
          const existing = state.items.find(
            (i) => i.productId === item.productId && i.skuId === item.skuId
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.id === existing.id
                  ? { ...i, quantity: Math.min(i.quantity + item.quantity, i.stock) }
                  : i
              ),
            };
          }
          return {
            items: [...state.items, { ...item, id: `cart-${Date.now()}`, checked: true }],
          };
        });
      },

      removeItem: (id) => {
        set((state) => ({ items: state.items.filter((i) => i.id !== id) }));
      },

      updateQuantity: (id, quantity) => {
        set((state) => ({
          items: state.items.map((i) => (i.id === id ? { ...i, quantity } : i)),
        }));
      },

      toggleCheck: (id) => {
        set((state) => ({
          items: state.items.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)),
        }));
      },

      toggleCheckAll: (checked) => {
        set((state) => ({
          items: state.items.map((i) => ({ ...i, checked })),
        }));
      },

      clearCart: () => set({ items: [] }),

      totalCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

      totalPrice: () =>
        get()
          .items.filter((i) => i.checked)
          .reduce((sum, i) => sum + i.price * i.quantity, 0),

      checkedItems: () => get().items.filter((i) => i.checked),
    }),
    { name: 'aura-cart' }
  )
);
