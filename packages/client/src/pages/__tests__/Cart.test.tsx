import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CartPage from '../Cart/index';
import { useCartStore } from '../../stores/cart';
import { act } from '@testing-library/react';
import type { CartItem } from '../../types';

vi.mock('../../components/ui/Icon', () => ({
  Icon: ({ name }: { name: string }) => <span data-testid={`icon-${name}`}>{name}</span>,
}));

const mockCartItems: CartItem[] = [
  {
    id: 'cart-1',
    productId: 'p1',
    skuId: 'sku1',
    name: '极简主义羊绒大衣',
    image: 'coat.jpg',
    specs: { 颜色: '黑色', 尺码: 'M' },
    price: 1299,
    quantity: 2,
    stock: 50,
    checked: true,
  },
  {
    id: 'cart-2',
    productId: 'p2',
    skuId: 'sku2',
    name: '经典白色衬衫',
    image: 'shirt.jpg',
    specs: { 颜色: '白色', 尺码: 'L' },
    price: 599,
    quantity: 1,
    stock: 30,
    checked: true,
  },
];

const renderCart = () => {
  return render(
    <MemoryRouter>
      <CartPage />
    </MemoryRouter>
  );
};

describe('Cart Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Empty Cart', () => {
    beforeEach(() => {
      act(() => {
        useCartStore.setState({ items: [] });
      });
    });

    it('should show empty cart message', () => {
      renderCart();

      expect(screen.getByText('购物车是空的')).toBeInTheDocument();
    });

    it('should show link to go shopping', () => {
      renderCart();

      const link = screen.getByText('去逛逛');
      expect(link).toBeInTheDocument();
      expect(link.closest('a')).toHaveAttribute('href', '/');
    });

    it('should show shopping cart icon', () => {
      renderCart();

      expect(screen.getByTestId('icon-shopping_cart')).toBeInTheDocument();
    });
  });

  describe('Cart with Items', () => {
    beforeEach(() => {
      act(() => {
        useCartStore.setState({ items: mockCartItems });
      });
    });

    it('should display cart items', () => {
      renderCart();

      expect(screen.getByText('极简主义羊绒大衣')).toBeInTheDocument();
      expect(screen.getByText('经典白色衬衫')).toBeInTheDocument();
    });

    it('should display item specs', () => {
      renderCart();

      expect(screen.getByText('黑色 | M')).toBeInTheDocument();
      expect(screen.getByText('白色 | L')).toBeInTheDocument();
    });

    it('should display item prices', () => {
      renderCart();

      // Price for coat: ¥ 1,299.00
      const priceElements = screen.getAllByText(/1,299\.00/);
      expect(priceElements.length).toBeGreaterThan(0);
    });

    it('should display total count', () => {
      renderCart();

      // Total count: 2 + 1 = 3
      expect(screen.getByText(/3 件商品/)).toBeInTheDocument();
    });

    it('should display total price for checked items', () => {
      renderCart();

      // Total: 1299*2 + 599*1 = 3197
      const totalElements = screen.getAllByText(/3,197\.00/);
      expect(totalElements.length).toBeGreaterThan(0);
    });

    it('should increase item quantity', () => {
      renderCart();

      // Find add buttons (there are multiple items)
      const addButtons = screen.getAllByTestId('icon-add');
      fireEvent.click(addButtons[0].closest('button')!);

      const { items } = useCartStore.getState();
      expect(items[0].quantity).toBe(3);
    });

    it('should decrease item quantity', () => {
      renderCart();

      const removeButtons = screen.getAllByTestId('icon-remove');
      fireEvent.click(removeButtons[0].closest('button')!);

      const { items } = useCartStore.getState();
      expect(items[0].quantity).toBe(1);
    });

    it('should not decrease quantity below 1', () => {
      act(() => {
        useCartStore.setState({
          items: [{ ...mockCartItems[0], quantity: 1 }],
        });
      });

      renderCart();

      const removeButtons = screen.getAllByTestId('icon-remove');
      fireEvent.click(removeButtons[0].closest('button')!);

      const { items } = useCartStore.getState();
      expect(items[0].quantity).toBe(1);
    });

    it('should remove item when clicking delete button', () => {
      renderCart();

      const deleteButtons = screen.getAllByTestId('icon-delete');
      fireEvent.click(deleteButtons[0].closest('button')!);

      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
      expect(items[0].id).toBe('cart-2');
    });

    it('should have checkout link', () => {
      renderCart();

      const checkoutLink = screen.getByText('去结算');
      expect(checkoutLink.closest('a')).toHaveAttribute('href', '/checkout');
    });

    it('should display order summary section', () => {
      renderCart();

      expect(screen.getByText('订单摘要')).toBeInTheDocument();
      expect(screen.getByText('商品小计')).toBeInTheDocument();
      expect(screen.getByText('运费')).toBeInTheDocument();
      expect(screen.getByText('免运费')).toBeInTheDocument();
    });
  });
});
