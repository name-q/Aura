import { describe, it, expect, beforeEach } from 'vitest';
import { useCartStore } from '../cart';
import { act } from '@testing-library/react';

describe('useCartStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    act(() => {
      useCartStore.setState({ items: [] });
    });
  });

  describe('addItem', () => {
    it('should add a new item to the cart', () => {
      const { addItem } = useCartStore.getState();

      act(() => {
        addItem({
          productId: 'p1',
          skuId: 'sku1',
          name: 'Test Product',
          image: 'img.jpg',
          specs: { color: 'red' },
          price: 100,
          quantity: 1,
          stock: 50,
        });
      });

      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
      expect(items[0].productId).toBe('p1');
      expect(items[0].name).toBe('Test Product');
      expect(items[0].price).toBe(100);
      expect(items[0].quantity).toBe(1);
      expect(items[0].checked).toBe(true);
      expect(items[0].id).toMatch(/^cart-/);
    });

    it('should increase quantity when adding existing item', () => {
      const { addItem } = useCartStore.getState();

      act(() => {
        addItem({
          productId: 'p1',
          skuId: 'sku1',
          name: 'Test Product',
          image: 'img.jpg',
          specs: { color: 'red' },
          price: 100,
          quantity: 2,
          stock: 50,
        });
      });

      act(() => {
        addItem({
          productId: 'p1',
          skuId: 'sku1',
          name: 'Test Product',
          image: 'img.jpg',
          specs: { color: 'red' },
          price: 100,
          quantity: 3,
          stock: 50,
        });
      });

      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
      expect(items[0].quantity).toBe(5);
    });

    it('should not exceed stock when adding quantity', () => {
      const { addItem } = useCartStore.getState();

      act(() => {
        addItem({
          productId: 'p1',
          skuId: 'sku1',
          name: 'Test Product',
          image: 'img.jpg',
          specs: {},
          price: 100,
          quantity: 8,
          stock: 10,
        });
      });

      act(() => {
        addItem({
          productId: 'p1',
          skuId: 'sku1',
          name: 'Test Product',
          image: 'img.jpg',
          specs: {},
          price: 100,
          quantity: 5,
          stock: 10,
        });
      });

      const { items } = useCartStore.getState();
      expect(items[0].quantity).toBe(10); // capped at stock
    });

    it('should treat different SKUs as different items', () => {
      const { addItem } = useCartStore.getState();

      act(() => {
        addItem({
          productId: 'p1',
          skuId: 'sku1',
          name: 'Product - Red',
          image: 'img.jpg',
          specs: { color: 'red' },
          price: 100,
          quantity: 1,
          stock: 50,
        });
        addItem({
          productId: 'p1',
          skuId: 'sku2',
          name: 'Product - Blue',
          image: 'img.jpg',
          specs: { color: 'blue' },
          price: 100,
          quantity: 1,
          stock: 50,
        });
      });

      const { items } = useCartStore.getState();
      expect(items).toHaveLength(2);
    });
  });

  describe('removeItem', () => {
    it('should remove an item by id', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 1, stock: 10, checked: true },
            { id: 'cart-2', productId: 'p2', skuId: 'sku2', name: 'B', image: '', specs: {}, price: 200, quantity: 2, stock: 10, checked: true },
          ],
        });
      });

      act(() => {
        useCartStore.getState().removeItem('cart-1');
      });

      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
      expect(items[0].id).toBe('cart-2');
    });

    it('should do nothing when removing non-existent id', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 1, stock: 10, checked: true },
          ],
        });
      });

      act(() => {
        useCartStore.getState().removeItem('nonexistent');
      });

      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
    });
  });

  describe('updateQuantity', () => {
    it('should update quantity for a specific item', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 1, stock: 10, checked: true },
          ],
        });
      });

      act(() => {
        useCartStore.getState().updateQuantity('cart-1', 5);
      });

      const { items } = useCartStore.getState();
      expect(items[0].quantity).toBe(5);
    });

    it('should enforce minimum quantity of 1', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 3, stock: 10, checked: true },
          ],
        });
      });

      act(() => {
        useCartStore.getState().updateQuantity('cart-1', 0);
      });

      const { items } = useCartStore.getState();
      expect(items[0].quantity).toBe(1);
    });

    it('should enforce minimum quantity of 1 for negative values', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 3, stock: 10, checked: true },
          ],
        });
      });

      act(() => {
        useCartStore.getState().updateQuantity('cart-1', -5);
      });

      const { items } = useCartStore.getState();
      expect(items[0].quantity).toBe(1);
    });
  });

  describe('toggleCheck', () => {
    it('should toggle checked state of an item', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 1, stock: 10, checked: true },
          ],
        });
      });

      act(() => {
        useCartStore.getState().toggleCheck('cart-1');
      });

      expect(useCartStore.getState().items[0].checked).toBe(false);

      act(() => {
        useCartStore.getState().toggleCheck('cart-1');
      });

      expect(useCartStore.getState().items[0].checked).toBe(true);
    });
  });

  describe('toggleCheckAll', () => {
    it('should check all items', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 1, stock: 10, checked: false },
            { id: 'cart-2', productId: 'p2', skuId: 'sku2', name: 'B', image: '', specs: {}, price: 200, quantity: 2, stock: 10, checked: false },
          ],
        });
      });

      act(() => {
        useCartStore.getState().toggleCheckAll(true);
      });

      const { items } = useCartStore.getState();
      expect(items.every((i) => i.checked)).toBe(true);
    });

    it('should uncheck all items', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 1, stock: 10, checked: true },
            { id: 'cart-2', productId: 'p2', skuId: 'sku2', name: 'B', image: '', specs: {}, price: 200, quantity: 2, stock: 10, checked: true },
          ],
        });
      });

      act(() => {
        useCartStore.getState().toggleCheckAll(false);
      });

      const { items } = useCartStore.getState();
      expect(items.every((i) => !i.checked)).toBe(true);
    });
  });

  describe('clearCart', () => {
    it('should remove all items', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 1, stock: 10, checked: true },
            { id: 'cart-2', productId: 'p2', skuId: 'sku2', name: 'B', image: '', specs: {}, price: 200, quantity: 2, stock: 10, checked: true },
          ],
        });
      });

      act(() => {
        useCartStore.getState().clearCart();
      });

      expect(useCartStore.getState().items).toHaveLength(0);
    });
  });

  describe('totalCount', () => {
    it('should calculate total quantity of all items', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 2, stock: 10, checked: true },
            { id: 'cart-2', productId: 'p2', skuId: 'sku2', name: 'B', image: '', specs: {}, price: 200, quantity: 3, stock: 10, checked: false },
          ],
        });
      });

      expect(useCartStore.getState().totalCount()).toBe(5);
    });

    it('should return 0 for empty cart', () => {
      expect(useCartStore.getState().totalCount()).toBe(0);
    });
  });

  describe('totalPrice', () => {
    it('should calculate total price of checked items only', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 2, stock: 10, checked: true },
            { id: 'cart-2', productId: 'p2', skuId: 'sku2', name: 'B', image: '', specs: {}, price: 200, quantity: 3, stock: 10, checked: false },
            { id: 'cart-3', productId: 'p3', skuId: 'sku3', name: 'C', image: '', specs: {}, price: 50, quantity: 4, stock: 10, checked: true },
          ],
        });
      });

      // Only checked items: 100*2 + 50*4 = 400
      expect(useCartStore.getState().totalPrice()).toBe(400);
    });

    it('should return 0 when no items are checked', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 2, stock: 10, checked: false },
          ],
        });
      });

      expect(useCartStore.getState().totalPrice()).toBe(0);
    });

    it('should return 0 for empty cart', () => {
      expect(useCartStore.getState().totalPrice()).toBe(0);
    });
  });

  describe('checkedItems', () => {
    it('should return only checked items', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: 100, quantity: 1, stock: 10, checked: true },
            { id: 'cart-2', productId: 'p2', skuId: 'sku2', name: 'B', image: '', specs: {}, price: 200, quantity: 2, stock: 10, checked: false },
            { id: 'cart-3', productId: 'p3', skuId: 'sku3', name: 'C', image: '', specs: {}, price: 50, quantity: 1, stock: 10, checked: true },
          ],
        });
      });

      const checked = useCartStore.getState().checkedItems();
      expect(checked).toHaveLength(2);
      expect(checked[0].id).toBe('cart-1');
      expect(checked[1].id).toBe('cart-3');
    });
  });

  describe('defensive handling', () => {
    it('should handle corrupted items state (non-array)', () => {
      // Simulate corrupted localStorage data
      act(() => {
        useCartStore.setState({ items: 'corrupted' as unknown as [] });
      });

      // Methods should not crash
      expect(useCartStore.getState().totalCount()).toBe(0);
      expect(useCartStore.getState().totalPrice()).toBe(0);
      expect(useCartStore.getState().checkedItems()).toEqual([]);
    });

    it('should handle items with missing price/quantity', () => {
      act(() => {
        useCartStore.setState({
          items: [
            { id: 'cart-1', productId: 'p1', skuId: 'sku1', name: 'A', image: '', specs: {}, price: undefined as unknown as number, quantity: undefined as unknown as number, stock: 10, checked: true },
          ],
        });
      });

      // Should not crash, treat as 0
      expect(useCartStore.getState().totalCount()).toBe(0);
      expect(useCartStore.getState().totalPrice()).toBe(0);
    });
  });
});
