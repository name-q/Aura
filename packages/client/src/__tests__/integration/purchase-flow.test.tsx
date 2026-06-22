/**
 * 集成测试：完整购买流程
 * 测试从搜索商品 → 查看详情 → 加入购物车 → 结算的完整用户流程
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Search from '../../pages/Search/index';
import ProductDetailPage from '../../pages/ProductDetail/index';
import CartPage from '../../pages/Cart/index';
import { productService } from '../../services/product';
import { useCartStore } from '../../stores/cart';
import type { Product, PaginatedResult } from '../../types';

// Mock services
vi.mock('../../services/product', () => ({
  productService: {
    getProducts: vi.fn(),
    getProductById: vi.fn(),
  },
}));

// Mock Icon component
vi.mock('../../components/ui/Icon', () => ({
  Icon: ({ name }: { name: string }) => <span data-testid={`icon-${name}`}>{name}</span>,
}));

// Mock Button component
vi.mock('../../components/ui/Button', () => ({
  Button: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} {...props}>{children}</button>
  ),
}));

// Mock Pagination component
vi.mock('../../components/ui/Pagination', () => ({
  Pagination: ({ current, onChange }: any) => (
    <div data-testid="pagination">
      <span>Page {current}</span>
      <button onClick={() => onChange(current + 1)}>Next</button>
    </div>
  ),
}));

// Mock ProductCard to render a clickable link
vi.mock('../../components/ProductCard', () => ({
  default: ({ product }: { product: Product }) => (
    <a href={`/product/${product.id}`} data-testid={`product-card-${product.id}`}>
      <span>{product.name}</span>
      <span>¥{product.price}</span>
    </a>
  ),
}));

const mockProducts: Product[] = [
  {
    id: 'product-1',
    name: '极简主义羊绒大衣',
    description: '精选优质材料，匠心工艺打造',
    price: 1299,
    originalPrice: 1699,
    images: ['img1.jpg', 'img2.jpg'],
    category: '服装',
    categoryId: '1',
    tags: ['新品'],
    sales: 500,
  unit: '件',
  minOrder: 1,
    stock: 50,
    skus: [
      { id: 'sku-1', name: '黑色 M', specs: { 颜色: '黑色', 尺码: 'M' }, price: 1299, stock: 30 },
    ],
    specs: [
      { name: '颜色', values: [{ label: '黑色', value: '黑色' }] },
    ],
    details: '<p>精选优质材料</p>',
    createdAt: '2024-01-01',
  },
  {
    id: 'product-2',
    name: '经典白色衬衫',
    description: '舒适透气，四季皆宜',
    price: 599,
    originalPrice: 799,
    images: ['img3.jpg'],
    category: '服装',
    categoryId: '1',
    tags: ['热卖'],
    sales: 1200,
  unit: '件',
  minOrder: 1,
    stock: 100,
    skus: [
      { id: 'sku-2', name: '白色 L', specs: { 颜色: '白色', 尺码: 'L' }, price: 599, stock: 60 },
    ],
    specs: [
      { name: '颜色', values: [{ label: '白色', value: '白色' }] },
    ],
    details: '<p>舒适透气</p>',
    createdAt: '2024-01-02',
  },
];

const mockSearchResult: PaginatedResult<Product> = {
  items: mockProducts,
  total: 2,
  page: 1,
  pageSize: 15,
  totalPages: 1,
};

describe('Purchase Flow Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset cart state
    useCartStore.setState({ items: [] });
  });

  describe('Search → Product List', () => {
    it('should display search results and allow navigation to product detail', async () => {
      vi.mocked(productService.getProducts).mockResolvedValue(mockSearchResult);

      render(
        <MemoryRouter initialEntries={['/search?keyword=羊绒']}>
          <Routes>
            <Route path="/search" element={<Search />} />
          </Routes>
        </MemoryRouter>
      );

      // Wait for products to load
      await waitFor(() => {
        expect(screen.getByText('极简主义羊绒大衣')).toBeInTheDocument();
        expect(screen.getByText('经典白色衬衫')).toBeInTheDocument();
      });

      // Verify search result count
      expect(screen.getByText(/共 2 件商品/)).toBeInTheDocument();

      // Verify product card links to detail page
      const productLink = screen.getByTestId('product-card-product-1');
      expect(productLink).toHaveAttribute('href', '/product/product-1');
    });

    it('should pass correct search params to service', async () => {
      vi.mocked(productService.getProducts).mockResolvedValue(mockSearchResult);

      render(
        <MemoryRouter initialEntries={['/search?keyword=大衣&sortBy=price_asc']}>
          <Routes>
            <Route path="/search" element={<Search />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(productService.getProducts).toHaveBeenCalledWith({
          keyword: '大衣',
          categoryId: undefined,
          sortBy: 'price_asc',
          page: 1,
          pageSize: 15,
        });
      });
    });
  });

  describe('Product Detail → Add to Cart', () => {
    it('should load product detail and add to cart', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProducts[0]);

      render(
        <MemoryRouter initialEntries={['/product/product-1']}>
          <Routes>
            <Route path="/product/:id" element={<ProductDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      // Wait for product to load
      await waitFor(() => {
        const nameElements = screen.getAllByText('极简主义羊绒大衣');
        expect(nameElements.length).toBeGreaterThanOrEqual(1);
      });

      // Verify product info is displayed
      expect(screen.getByText('精选优质材料，匠心工艺打造')).toBeInTheDocument();
      expect(screen.getByText(/1,299\.00/)).toBeInTheDocument();

      // Add to cart
      const addToCartBtn = screen.getByText('加入购物车');
      fireEvent.click(addToCartBtn);

      // Verify cart state
      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        productId: 'product-1',
        skuId: 'sku-1',
        name: '极简主义羊绒大衣',
        price: 1299,
        quantity: 1,
        stock: 50,
      });
    });

    it('should add multiple quantities to cart', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProducts[0]);

      render(
        <MemoryRouter initialEntries={['/product/product-1']}>
          <Routes>
            <Route path="/product/:id" element={<ProductDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        const nameElements = screen.getAllByText('极简主义羊绒大衣');
        expect(nameElements.length).toBeGreaterThanOrEqual(1);
      });

      // Increase quantity to 3
      const addButtons = screen.getAllByTestId('icon-add');
      fireEvent.click(addButtons[0].closest('button')!);
      fireEvent.click(addButtons[0].closest('button')!);

      expect(screen.getByDisplayValue('3')).toBeInTheDocument();

      // Add to cart
      fireEvent.click(screen.getByText('加入购物车'));

      const { items } = useCartStore.getState();
      expect(items[0].quantity).toBe(3);
    });
  });

  describe('Cart Management', () => {
    it('should display cart items and calculate totals correctly', () => {
      // Pre-populate cart
      useCartStore.setState({
        items: [
          {
            id: 'cart-1',
            productId: 'product-1',
            skuId: 'sku-1',
            name: '极简主义羊绒大衣',
            image: 'img1.jpg',
            specs: { 颜色: '黑色', 尺码: 'M' },
            price: 1299,
            quantity: 2,
            stock: 50,
            checked: true,
          },
          {
            id: 'cart-2',
            productId: 'product-2',
            skuId: 'sku-2',
            name: '经典白色衬衫',
            image: 'img3.jpg',
            specs: { 颜色: '白色', 尺码: 'L' },
            price: 599,
            quantity: 1,
            stock: 100,
            checked: true,
          },
        ],
      });

      render(
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      );

      // Verify items are displayed
      expect(screen.getByText('极简主义羊绒大衣')).toBeInTheDocument();
      expect(screen.getByText('经典白色衬衫')).toBeInTheDocument();

      // Verify total count: 2 + 1 = 3
      expect(screen.getByText(/3 件商品/)).toBeInTheDocument();

      // Verify total price: 1299*2 + 599*1 = 3197
      const totalElements = screen.getAllByText(/3,197\.00/);
      expect(totalElements.length).toBeGreaterThan(0);
    });

    it('should update quantity and recalculate totals', () => {
      useCartStore.setState({
        items: [
          {
            id: 'cart-1',
            productId: 'product-1',
            skuId: 'sku-1',
            name: '极简主义羊绒大衣',
            image: 'img1.jpg',
            specs: { 颜色: '黑色' },
            price: 1299,
            quantity: 1,
            stock: 50,
            checked: true,
          },
        ],
      });

      render(
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      );

      // Increase quantity
      const addButton = screen.getByTestId('icon-add').closest('button')!;
      fireEvent.click(addButton);

      // Verify updated quantity in store
      expect(useCartStore.getState().items[0].quantity).toBe(2);

      // Verify updated total price: 1299 * 2 = 2598
      expect(useCartStore.getState().totalPrice()).toBe(2598);
    });

    it('should remove item from cart', () => {
      useCartStore.setState({
        items: [
          {
            id: 'cart-1',
            productId: 'product-1',
            skuId: 'sku-1',
            name: '极简主义羊绒大衣',
            image: 'img1.jpg',
            specs: {},
            price: 1299,
            quantity: 1,
            stock: 50,
            checked: true,
          },
          {
            id: 'cart-2',
            productId: 'product-2',
            skuId: 'sku-2',
            name: '经典白色衬衫',
            image: 'img3.jpg',
            specs: {},
            price: 599,
            quantity: 1,
            stock: 100,
            checked: true,
          },
        ],
      });

      render(
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      );

      // Remove first item
      const deleteButtons = screen.getAllByTestId('icon-delete');
      fireEvent.click(deleteButtons[0].closest('button')!);

      // Verify only second item remains
      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
      expect(items[0].name).toBe('经典白色衬衫');
    });

    it('should show empty cart after removing all items', () => {
      useCartStore.setState({
        items: [
          {
            id: 'cart-1',
            productId: 'product-1',
            skuId: 'sku-1',
            name: '极简主义羊绒大衣',
            image: 'img1.jpg',
            specs: {},
            price: 1299,
            quantity: 1,
            stock: 50,
            checked: true,
          },
        ],
      });

      const { rerender } = render(
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      );

      // Remove the item
      const deleteButton = screen.getByTestId('icon-delete').closest('button')!;
      fireEvent.click(deleteButton);

      // Re-render to reflect state change
      rerender(
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      );

      expect(screen.getByText('购物车是空的')).toBeInTheDocument();
    });

    it('should have checkout link when cart has items', () => {
      useCartStore.setState({
        items: [
          {
            id: 'cart-1',
            productId: 'product-1',
            skuId: 'sku-1',
            name: '极简主义羊绒大衣',
            image: 'img1.jpg',
            specs: {},
            price: 1299,
            quantity: 1,
            stock: 50,
            checked: true,
          },
        ],
      });

      render(
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      );

      const checkoutLink = screen.getByText('去结算');
      expect(checkoutLink.closest('a')).toHaveAttribute('href', '/checkout');
    });
  });

  describe('Full Purchase Flow: Search → Detail → Cart → Checkout', () => {
    it('should complete the full purchase flow', async () => {
      // Step 1: Search for products
      vi.mocked(productService.getProducts).mockResolvedValue(mockSearchResult);

      const { unmount } = render(
        <MemoryRouter initialEntries={['/search?keyword=大衣']}>
          <Routes>
            <Route path="/search" element={<Search />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('极简主义羊绒大衣')).toBeInTheDocument();
      });

      // Verify search results are displayed
      expect(screen.getByText(/搜索结果: "大衣"/)).toBeInTheDocument();
      unmount();

      // Step 2: View product detail
      vi.mocked(productService.getProductById).mockResolvedValue(mockProducts[0]);

      const { unmount: unmount2 } = render(
        <MemoryRouter initialEntries={['/product/product-1']}>
          <Routes>
            <Route path="/product/:id" element={<ProductDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        const nameElements = screen.getAllByText('极简主义羊绒大衣');
        expect(nameElements.length).toBeGreaterThanOrEqual(1);
      });

      // Step 3: Add to cart
      fireEvent.click(screen.getByText('加入购物车'));

      // Verify item was added
      expect(useCartStore.getState().items).toHaveLength(1);
      expect(useCartStore.getState().items[0].productId).toBe('product-1');
      unmount2();

      // Step 4: View cart and proceed to checkout
      render(
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      );

      // Verify cart shows the added item
      expect(screen.getByText('极简主义羊绒大衣')).toBeInTheDocument();
      expect(screen.getByText(/1 件商品/)).toBeInTheDocument();

      // Verify total price
      const totalElements = screen.getAllByText(/1,299\.00/);
      expect(totalElements.length).toBeGreaterThan(0);

      // Verify checkout link exists
      const checkoutLink = screen.getByText('去结算');
      expect(checkoutLink.closest('a')).toHaveAttribute('href', '/checkout');
    });

    it('should handle adding multiple different products to cart', async () => {
      // Add first product
      vi.mocked(productService.getProductById).mockResolvedValue(mockProducts[0]);

      const { unmount } = render(
        <MemoryRouter initialEntries={['/product/product-1']}>
          <Routes>
            <Route path="/product/:id" element={<ProductDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        const nameElements = screen.getAllByText('极简主义羊绒大衣');
        expect(nameElements.length).toBeGreaterThanOrEqual(1);
      });

      fireEvent.click(screen.getByText('加入购物车'));
      unmount();

      // Add second product
      vi.mocked(productService.getProductById).mockResolvedValue(mockProducts[1]);

      const { unmount: unmount2 } = render(
        <MemoryRouter initialEntries={['/product/product-2']}>
          <Routes>
            <Route path="/product/:id" element={<ProductDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        const nameElements = screen.getAllByText('经典白色衬衫');
        expect(nameElements.length).toBeGreaterThanOrEqual(1);
      });

      fireEvent.click(screen.getByText('加入购物车'));
      unmount2();

      // Verify cart has both items
      const { items } = useCartStore.getState();
      expect(items).toHaveLength(2);
      expect(items[0].productId).toBe('product-1');
      expect(items[1].productId).toBe('product-2');

      // Verify total price: 1299 + 599 = 1898
      expect(useCartStore.getState().totalPrice()).toBe(1898);

      // Render cart page
      render(
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      );

      expect(screen.getByText('极简主义羊绒大衣')).toBeInTheDocument();
      expect(screen.getByText('经典白色衬衫')).toBeInTheDocument();
      expect(screen.getByText(/2 件商品/)).toBeInTheDocument();
    });

    it('should handle adding same product multiple times (quantity accumulation)', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProducts[0]);

      // First visit - add 1
      const { unmount } = render(
        <MemoryRouter initialEntries={['/product/product-1']}>
          <Routes>
            <Route path="/product/:id" element={<ProductDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        const nameElements = screen.getAllByText('极简主义羊绒大衣');
        expect(nameElements.length).toBeGreaterThanOrEqual(1);
      });

      fireEvent.click(screen.getByText('加入购物车'));
      unmount();

      // Second visit - add 1 more
      const { unmount: unmount2 } = render(
        <MemoryRouter initialEntries={['/product/product-1']}>
          <Routes>
            <Route path="/product/:id" element={<ProductDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        const nameElements = screen.getAllByText('极简主义羊绒大衣');
        expect(nameElements.length).toBeGreaterThanOrEqual(1);
      });

      fireEvent.click(screen.getByText('加入购物车'));
      unmount2();

      // Should have 1 item with quantity 2
      const { items } = useCartStore.getState();
      expect(items).toHaveLength(1);
      expect(items[0].quantity).toBe(2);
      expect(useCartStore.getState().totalPrice()).toBe(2598);
    });
  });

  describe('Edge Cases', () => {
    it('should handle search with no results gracefully', async () => {
      vi.mocked(productService.getProducts).mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        pageSize: 15,
        totalPages: 0,
      });

      render(
        <MemoryRouter initialEntries={['/search?keyword=不存在的商品']}>
          <Routes>
            <Route path="/search" element={<Search />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('没有找到相关商品')).toBeInTheDocument();
      });
    });

    it('should handle product not found in detail page', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(null);

      render(
        <MemoryRouter initialEntries={['/product/nonexistent']}>
          <Routes>
            <Route path="/product/:id" element={<ProductDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('商品不存在')).toBeInTheDocument();
      });
    });

    it('should handle empty cart state correctly', () => {
      useCartStore.setState({ items: [] });

      render(
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      );

      expect(screen.getByText('购物车是空的')).toBeInTheDocument();
      expect(screen.getByText('去逛逛')).toBeInTheDocument();
    });

    it('should handle API errors during search without crashing', async () => {
      vi.mocked(productService.getProducts).mockRejectedValue(new Error('Network Error'));

      render(
        <MemoryRouter initialEntries={['/search?keyword=test']}>
          <Routes>
            <Route path="/search" element={<Search />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('没有找到相关商品')).toBeInTheDocument();
      });
    });

    it('should handle API errors during product detail without crashing', async () => {
      vi.mocked(productService.getProductById).mockRejectedValue(new Error('Server Error'));

      render(
        <MemoryRouter initialEntries={['/product/product-1']}>
          <Routes>
            <Route path="/product/:id" element={<ProductDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('商品不存在')).toBeInTheDocument();
      });
    });
  });
});
