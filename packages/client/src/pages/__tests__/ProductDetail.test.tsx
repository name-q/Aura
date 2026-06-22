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
    unit: "件",
    minOrder: 1,
  skus: [
    { id: 'sku-1', name: '黑色 M', specs: { 颜色: '黑色', 尺码: 'M' }, price: 1299, stock: 30, image: 'sku1.jpg' },
    { id: 'sku-2', name: '白色 L', specs: { 颜色: '白色', 尺码: 'L' }, price: 1399, stock: 20 },
    { id: 'sku-3', name: '黑色 L', specs: { 颜色: '黑色', 尺码: 'L' }, price: 1299, stock: 0 },
  ],
  specs: [
    { name: '颜色', values: [{ label: '黑色', value: '黑色' }, { label: '白色', value: '白色' }] },
    { name: '尺码', values: [{ label: 'M', value: 'M' }, { label: 'L', value: 'L' }] },
  ],
  details: '<p>精选优质材料</p>',
  createdAt: '2024-01-01',
};

const mockProductNoSpecs: Product = {
  id: 'product-2',
  name: '简约T恤',
  description: '舒适透气',
  price: 99,
  images: ['img1.jpg'],
  category: '服装',
  categoryId: '1',
  tags: [],
  sales: 100,
  stock: 200,
    unit: "件",
    minOrder: 1,
  skus: [],
  specs: [],
  details: '',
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

  describe('SKU Selector', () => {
    it('should render spec dimensions from SKU list', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

      renderProductDetail();

      await waitFor(() => {
        expect(screen.getByText('颜色')).toBeInTheDocument();
        expect(screen.getByText('尺码')).toBeInTheDocument();
        expect(screen.getByText('黑色')).toBeInTheDocument();
        expect(screen.getByText('白色')).toBeInTheDocument();
        expect(screen.getByText('M')).toBeInTheDocument();
        expect(screen.getByText('L')).toBeInTheDocument();
      });
    });

    it('should update price when selecting a SKU', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

      renderProductDetail();

      await waitFor(() => {
        expect(screen.getByText('白色')).toBeInTheDocument();
      });

      // Select 白色
      fireEvent.click(screen.getByText('白色'));
      // Select L
      fireEvent.click(screen.getByText('L'));

      // Price should update to 1399 (sku-2)
      await waitFor(() => {
        expect(screen.getByText(/1,399\.00/)).toBeInTheDocument();
      });
    });

    it('should show SKU image when selecting a SKU with image', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

      renderProductDetail();

      await waitFor(() => {
        expect(screen.getByText('黑色')).toBeInTheDocument();
      });

      // Select 黑色 (sku-1 has image)
      fireEvent.click(screen.getByText('黑色'));
      // Select M
      fireEvent.click(screen.getByText('M'));

      // The main image should now show sku1.jpg
      await waitFor(() => {
        const mainImg = document.querySelector('.aspect-square img') as HTMLImageElement;
        expect(mainImg).toBeInTheDocument();
        expect(mainImg?.src).toContain('sku1.jpg');
      });
    });

    it('should fallback to SPU image when SKU has no image', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

      renderProductDetail();

      await waitFor(() => {
        expect(screen.getByText('白色')).toBeInTheDocument();
      });

      // Select 白色 + L (sku-2 has no image)
      fireEvent.click(screen.getByText('白色'));
      fireEvent.click(screen.getByText('L'));

      // Should fallback to first SPU image
      await waitFor(() => {
        const mainImg = document.querySelector('.aspect-square img') as HTMLImageElement;
        expect(mainImg).toBeInTheDocument();
        expect(mainImg?.src).toContain('img1.jpg');
      });
    });

    it('should require all specs selected before adding to cart', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

      renderProductDetail();

      await waitFor(() => {
        expect(screen.getByText('黑色')).toBeInTheDocument();
      });

      // Only select one spec dimension
      fireEvent.click(screen.getByText('黑色'));

      // Try to add to cart
      const addToCartBtn = screen.getByText('加入购物车');
      fireEvent.click(addToCartBtn);

      // Cart should still be empty
      const { items } = useCartStore.getState();
      expect(items).toHaveLength(0);
    });

    it('should toggle spec selection on re-click', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

      renderProductDetail();

      await waitFor(() => {
        expect(screen.getByText('黑色')).toBeInTheDocument();
      });

      // Select 黑色
      fireEvent.click(screen.getByText('黑色'));
      // Deselect 黑色
      fireEvent.click(screen.getByText('黑色'));

      // Price should be back to default (product.price)
      await waitFor(() => {
        expect(screen.getByText(/1,299\.00/)).toBeInTheDocument();
      });
    });
  });

  describe('Cart Integration', () => {
    it('should add product to cart with selected SKU', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

      renderProductDetail();

      await waitFor(() => {
        expect(screen.getByText('黑色')).toBeInTheDocument();
      });

      // Select full specs
      fireEvent.click(screen.getByText('黑色'));
      fireEvent.click(screen.getByText('M'));

      // Add to cart
      const addToCartBtn = screen.getByText('加入购物车');
      fireEvent.click(addToCartBtn);

      await waitFor(() => {
        const { items } = useCartStore.getState();
        expect(items).toHaveLength(1);
        expect(items[0].skuId).toBe('sku-1');
        expect(items[0].price).toBe(1299);
        expect(items[0].image).toBe('sku1.jpg');
      });
    });

    it('should add product without specs directly to cart', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProductNoSpecs);

      renderProductDetail('product-2');

      await waitFor(() => {
        expect(screen.getAllByText('简约T恤').length).toBeGreaterThanOrEqual(1);
      });

      const addToCartBtn = screen.getByText('加入购物车');
      fireEvent.click(addToCartBtn);

      await waitFor(() => {
        const { items } = useCartStore.getState();
        expect(items).toHaveLength(1);
        expect(items[0].productId).toBe('product-2');
      });
    });
  });

  describe('Quantity Control', () => {
    it('should handle quantity increase/decrease', async () => {
      vi.mocked(productService.getProductById).mockResolvedValue(mockProduct);

      renderProductDetail();

      await waitFor(() => {
        const nameElements = screen.getAllByText('极简主义羊绒大衣');
        expect(nameElements.length).toBeGreaterThanOrEqual(1);
      });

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

      const removeButton = screen.getByTestId('icon-remove').closest('button')!;
      fireEvent.click(removeButton);

      expect(screen.getByDisplayValue('1')).toBeInTheDocument();
    });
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

    expect(screen.getByTestId('icon-image')).toBeInTheDocument();
  });

  it('should handle product with object-format images from API', async () => {
    const productWithObjectImages = {
      ...mockProduct,
      images: [
        { id: '1', url: 'http://example.com/img1.jpg', type: 'MAIN' },
        { id: '2', url: 'http://example.com/img2.jpg', type: 'MAIN' },
      ] as any,
    };
    vi.mocked(productService.getProductById).mockResolvedValue(productWithObjectImages);

    renderProductDetail();

    await waitFor(() => {
      const mainImg = document.querySelector('.aspect-square img') as HTMLImageElement;
      expect(mainImg).toBeInTheDocument();
      expect(mainImg?.src).toContain('img1.jpg');
    });
  });
});
