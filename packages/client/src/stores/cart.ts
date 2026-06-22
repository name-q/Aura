import { create } from 'zustand';
import { parseAmount } from '@/utils/money';
import { persist } from 'zustand/middleware';
import type { CartItem } from '@/types';
import api from '@/services/api';

interface CartState {
  items: CartItem[];
  loading: boolean;
  addItem: (item: Omit<CartItem, 'id' | 'checked'>) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  toggleCheck: (id: string) => void;
  toggleCheckAll: (checked: boolean) => void;
  clearCart: () => Promise<void>;
  fetchCart: () => Promise<void>;
  syncLocalToServer: () => Promise<void>;
  totalCount: () => number;
  totalPrice: () => number;
  checkedItems: () => CartItem[];
}

function isLoggedIn(): boolean {
  return !!localStorage.getItem('aura_token');
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      loading: false,

      addItem: async (item) => {
        if (isLoggedIn()) {
          try {
            const res: any = await api.post('/client/cart', {
              productId: item.productId,
              skuId: item.skuId,
              quantity: item.quantity || 1,
            });
            // 重新拉取购物车以保持同步
            await get().fetchCart();
            void res;
          } catch (err: any) {
            // 企业审核拦截(403)直接抛出，让调用方处理
            if (err?._httpStatus === 403) throw err;
            // 其他错误回退到本地
            addItemLocal(set, get, item);
          }
        } else {
          addItemLocal(set, get, item);
        }
      },

      removeItem: async (id) => {
        if (isLoggedIn()) {
          try {
            await api.delete(`/client/cart/${id}`);
            set((state) => ({
              items: state.items.filter((i) => i.id !== id),
            }));
          } catch {
            // 本地移除
            set((state) => ({
              items: state.items.filter((i) => i.id !== id),
            }));
          }
        } else {
          set((state) => ({
            items: (Array.isArray(state.items) ? state.items : []).filter((i) => i.id !== id),
          }));
        }
      },

      updateQuantity: async (id, quantity) => {
        const safeQuantity = Math.max(1, quantity);
        if (isLoggedIn()) {
          try {
            await api.put(`/client/cart/${id}`, { quantity: safeQuantity });
            set((state) => ({
              items: state.items.map((i) =>
                i.id === id ? { ...i, quantity: safeQuantity } : i
              ),
            }));
          } catch {
            set((state) => ({
              items: state.items.map((i) =>
                i.id === id ? { ...i, quantity: safeQuantity } : i
              ),
            }));
          }
        } else {
          set((state) => ({
            items: (Array.isArray(state.items) ? state.items : []).map((i) =>
              i.id === id ? { ...i, quantity: safeQuantity } : i
            ),
          }));
        }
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

      clearCart: async () => {
        if (isLoggedIn()) {
          try {
            await api.delete('/client/cart/clear');
          } catch {
            // ignore
          }
        }
        set({ items: [] });
      },

      fetchCart: async () => {
        if (!isLoggedIn()) return;
        set({ loading: true });
        try {
          const res: any = await api.get('/client/cart');
          const list = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
          const items: CartItem[] = list.map((item: any) => ({
            id: item.id,
            productId: item.productId,
            skuId: item.skuId,
            name: item.product?.name || item.name || '',
            image: item.product?.image || item.product?.images?.[0] || item.image || '',
            specs: item.sku?.specs || item.specs || {},
            price: parseAmount(item.sku?.price ?? item.price),
            quantity: item.quantity || 1,
            stock: item.sku?.stock ?? item.stock ?? 999,
            checked: true,
            unit: item.product?.unit || item.unit || '件',
            minOrder: item.product?.minOrder || item.minOrder || 1,
          }));
          set({ items });
        } catch {
          // keep local items
        } finally {
          set({ loading: false });
        }
      },

      syncLocalToServer: async () => {
        if (!isLoggedIn()) return;
        const localItems = get().items;
        if (!localItems.length) return;

        // 将本地购物车逐个同步到服务端
        for (const item of localItems) {
          try {
            await api.post('/client/cart', {
              productId: item.productId,
              skuId: item.skuId,
              quantity: item.quantity,
            });
          } catch {
            // ignore individual failures
          }
        }
        // 同步完成后拉取服务端数据
        await get().fetchCart();
      },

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
      onRehydrateStorage: () => (state) => {
        if (state && !Array.isArray(state.items)) {
          state.items = [];
        }
      },
    }
  )
);

/** 本地添加购物车项 */
function addItemLocal(
  set: (fn: (state: CartState) => Partial<CartState>) => void,
  get: () => CartState,
  item: Omit<CartItem, 'id' | 'checked'>
) {
  void get;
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
}
