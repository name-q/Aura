import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProductDetailPage from '../ProductDetail/index';
import { productService } from '../../services/product';
import { useCartStore } from '../../stores/cart';
import type { Product } from '../../types';

vi.mock('../../services/product', () => ({
  productService: {
    getProductById: vi.fn(),
  },
}));

vi.mock('../../components/ui/Icon', () => ({
  Icon: ({ name }: { name: string }) => <span data-testid={`icon-${name}`}>{name}</span>,
}));

vi.mock('../../components/ui/Button', () => ({
  Button: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} {...props}>{children}</button>
  ),
}));

const mockProduct: Product = {
  id: 'product-1',
  name: '极简主义羊绒大衣',
  description: '精选优质材料，匠心工艺打造',
  price: 1299,
  originalPrice: 1699,
  images: ['img1.jpg', 'img2.jpg', 'img3.jpg'],
  category: '服装',
  categoryId: '1',
  tags: ['新品'],
  sales: 500,
  stock: 50,
  skus: [
    { id: 'sku-1', name: '黑色 M', specs: { 颜色: '黑色', 尺码: 'M' }, price: 1299, stock: 30 },
    { id: 'sku-2', name: '白色 L', specs: { 颜色: '白色', 尺码: 'L' }, price: 1299, stock: 20 },
  ],
  specs: [
    { name: '颜色', values: [{ label: '黑色', value: '黑色' }, { label: '白色', value: '白色' }] },
    { name: '尺码', values: [{ label: 'M', value: 'M' }, { label: 'L', value: 'L' }] },
  ],
  details: '<p>精选优质材料</p>',
  createdAt: '2024-01-01',
};

const renderProductDetail = (productId = 'product-1') => {
  return render(
    <MemoryRouter initialEntries={[`/product/${productId}`]}>
      <Routes>
        <Route path="/product/:id" element={<ProductDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
};

describe('ProductDetail Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useCartStore.setState({ items: [] });
  });

  it('should show loading state initially', () => {
    vi.mocked(productService.getProductById).mockReturnValue(new Promise(() => {}));

    renderProductDetail();

    const spinner = document.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('should render product details after loading', async () => {
    vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

    renderProductDetail();

    await waitFor(() => {
      // Product name appears in breadcrumb and h1, use getAllByText
      const nameElements = screen.getAllByText('极简主义羊绒大衣');
      expect(nameElements.length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('精选优质材料，匠心工艺打造')).toBeInTheDocument();
      expect(screen.getByText('服装')).toBeInTheDocument();
    });
  });

  it('should display price correctly', async () => {
    vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

    renderProductDetail();

    await waitFor(() => {
      expect(screen.getByText(/1,299\.00/)).toBeInTheDocument();
      expect(screen.getByText(/1,699\.00/)).toBeInTheDocument();
    });
  });

  it('should show "商品不存在" when product is null', async () => {
    vi.mocked(productService.getProductById).mockResolvedValue(null);

    renderProductDetail('nonexistent');

    await waitFor(() => {
      expect(screen.getByText('商品不存在')).toBeInTheDocument();
      expect(screen.getByText('返回首页')).toBeInTheDocument();
    });
  });

  it('should show "商品不存在" when API throws', async () => {
    vi.mocked(productService.getProductById).mockRejectedValue(new Error('Not Found'));

    renderProductDetail('bad-id');

    await waitFor(() => {
      expect(screen.getByText('商品不存在')).toBeInTheDocument();
    });
  });

  it('should add product to cart when clicking add to cart button', async () => {
    vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

    renderProductDetail();

    await waitFor(() => {
      const nameElements = screen.getAllByText('极简主义羊绒大衣');
      expect(nameElements.length).toBeGreaterThanOrEqual(1);
    });

    const addToCartBtn = screen.getByText('加入购物车');
    fireEvent.click(addToCartBtn);

    const { items } = useCartStore.getState();
    expect(items).toHaveLength(1);
    expect(items[0].productId).toBe('product-1');
    expect(items[0].name).toBe('极简主义羊绒大衣');
    expect(items[0].price).toBe(1299);
    expect(items[0].quantity).toBe(1);
  });

  it('should handle quantity increase/decrease', async () => {
    vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

    renderProductDetail();

    await waitFor(() => {
      const nameElements = screen.getAllByText('极简主义羊绒大衣');
      expect(nameElements.length).toBeGreaterThanOrEqual(1);
    });

    // Find the quantity display
    const quantityInput = screen.getByDisplayValue('1');
    expect(quantityInput).toBeInTheDocument();

    // Click the add button
    const addButtons = screen.getAllByTestId('icon-add');
    fireEvent.click(addButtons[0].closest('button')!);

    expect(screen.getByDisplayValue('2')).toBeInTheDocument();
  });

  it('should not decrease quantity below 1', async () => {
    vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

    renderProductDetail();

    await waitFor(() => {
      const nameElements = screen.getAllByText('极简主义羊绒大衣');
      expect(nameElements.length).toBeGreaterThanOrEqual(1);
    });

    // Click the remove button
    const removeButton = screen.getByTestId('icon-remove').closest('button')!;
    fireEvent.click(removeButton);

    expect(screen.getByDisplayValue('1')).toBeInTheDocument();
  });

  it('should render breadcrumb navigation', async () => {
    vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

    renderProductDetail();

    await waitFor(() => {
      expect(screen.getByText('首页')).toBeInTheDocument();
      expect(screen.getByText('全部商品')).toBeInTheDocument();
    });
  });

  it('should handle product with empty images array', async () => {
    const productNoImages = { ...mockProduct, images: [] };
    vi.mocked(productService.getProductById).mockResolvedValue(productNoImages);

    renderProductDetail();

    await waitFor(() => {
      const nameElements = screen.getAllByText('极简主义羊绒大衣');
      expect(nameElements.length).toBeGreaterThanOrEqual(1);
    });

    // Should show image placeholder icon
    expect(screen.getByTestId('icon-image')).toBeInTheDocument();
  });
});
