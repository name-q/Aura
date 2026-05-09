import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from '../Home/index';
import { productService } from '../../services/product';
import type { Product } from '../../types';

// Mock the product service
vi.mock('../../services/product', () => ({
  productService: {
    getHotProducts: vi.fn(),
    getNewProducts: vi.fn(),
  },
}));

// Mock the ProductCard component to simplify testing
vi.mock('../../components/ProductCard', () => ({
  default: ({ product }: { product: Product }) => (
    <div data-testid={`product-card-${product.id}`}>{product.name}</div>
  ),
}));

// Mock Icon component
vi.mock('../../components/ui/Icon', () => ({
  Icon: ({ name }: { name: string }) => <span data-testid={`icon-${name}`} />,
}));

// Mock Button component
vi.mock('../../components/ui/Button', () => ({
  Button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
}));

const mockProducts: Product[] = [
  {
    id: 'p1',
    name: 'Product 1',
    description: 'Desc 1',
    price: 100,
    images: ['img1.jpg'],
    category: '服装',
    categoryId: '1',
    tags: ['新品'],
    sales: 500,
    stock: 50,
    skus: [],
    specs: [],
    details: '',
    createdAt: '2024-01-01',
  },
  {
    id: 'p2',
    name: 'Product 2',
    description: 'Desc 2',
    price: 200,
    images: ['img2.jpg'],
    category: '鞋靴',
    categoryId: '2',
    tags: [],
    sales: 300,
    stock: 30,
    skus: [],
    specs: [],
    details: '',
    createdAt: '2024-01-02',
  },
];

const renderHome = () => {
  return render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>
  );
};

describe('Home Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should show loading spinner initially', () => {
    vi.mocked(productService.getHotProducts).mockReturnValue(new Promise(() => {})); // never resolves
    vi.mocked(productService.getNewProducts).mockReturnValue(new Promise(() => {}));

    renderHome();

    // Loading spinner should be visible (the animate-spin div)
    const spinner = document.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('should render products after loading', async () => {
    vi.mocked(productService.getHotProducts).mockResolvedValue(mockProducts);
    vi.mocked(productService.getNewProducts).mockResolvedValue(mockProducts);

    renderHome();

    await waitFor(() => {
      // Products appear in both hot and new sections, use testid
      expect(screen.getAllByTestId(/product-card-p1/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByTestId(/product-card-p2/).length).toBeGreaterThanOrEqual(1);
    });
  });

  it('should render hot products section with title', async () => {
    vi.mocked(productService.getHotProducts).mockResolvedValue(mockProducts);
    vi.mocked(productService.getNewProducts).mockResolvedValue([]);

    renderHome();

    await waitFor(() => {
      expect(screen.getByText('推荐集采物资')).toBeInTheDocument();
    });
  });

  it('should render new products section with title', async () => {
    vi.mocked(productService.getHotProducts).mockResolvedValue([]);
    vi.mocked(productService.getNewProducts).mockResolvedValue(mockProducts);

    renderHome();

    await waitFor(() => {
      expect(screen.getByText('新品上架')).toBeInTheDocument();
    });
  });

  it('should not render product sections when data is empty', async () => {
    vi.mocked(productService.getHotProducts).mockResolvedValue([]);
    vi.mocked(productService.getNewProducts).mockResolvedValue([]);

    renderHome();

    await waitFor(() => {
      expect(document.querySelector('.animate-spin')).not.toBeInTheDocument();
    });

    expect(screen.queryByText('推荐集采物资')).not.toBeInTheDocument();
    expect(screen.queryByText('新品上架')).not.toBeInTheDocument();
  });

  it('should handle API errors gracefully', async () => {
    vi.mocked(productService.getHotProducts).mockRejectedValue(new Error('Error'));
    vi.mocked(productService.getNewProducts).mockRejectedValue(new Error('Error'));

    renderHome();

    await waitFor(() => {
      expect(document.querySelector('.animate-spin')).not.toBeInTheDocument();
    });

    // Should not crash, just show empty state
    expect(screen.queryByText('推荐集采物资')).not.toBeInTheDocument();
  });

  it('should render hero banner section', async () => {
    vi.mocked(productService.getHotProducts).mockResolvedValue(mockProducts);
    vi.mocked(productService.getNewProducts).mockResolvedValue(mockProducts);

    renderHome();

    await waitFor(() => {
      expect(screen.getByText('企业采购季')).toBeInTheDocument();
      expect(screen.getByText('立即选购')).toBeInTheDocument();
    });
  });
});
