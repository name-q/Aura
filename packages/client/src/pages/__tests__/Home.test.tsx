import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from '../Home/index';
import api from '../../services/api';
import { productService } from '../../services/product';
import type { Product } from '../../types';

// Mock api
vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn(),
  },
}));

// Mock the product service
vi.mock('../../services/product', () => ({
  productService: {
    getHotProducts: vi.fn(),
    getNewProducts: vi.fn(),
    getProducts: vi.fn(),
    getCategories: vi.fn(),
  },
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
    unit: "件",
    minOrder: 1,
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
    unit: "件",
    minOrder: 1,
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
    // Default: no page config, falls back to default template
    vi.mocked(api.get).mockRejectedValue(new Error('No config'));
    vi.mocked(productService.getHotProducts).mockResolvedValue(mockProducts);
    vi.mocked(productService.getNewProducts).mockResolvedValue(mockProducts);
  });

  it('should show loading spinner initially', () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => {})); // never resolves

    renderHome();

    const spinner = document.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('should render default template when no config exists', async () => {
    renderHome();

    await waitFor(() => {
      // Default template has "企业采购季" in hero banner
      expect(screen.getByText('企业采购季')).toBeInTheDocument();
    });
  });

  it('should render hero banner with CTA button', async () => {
    renderHome();

    await waitFor(() => {
      expect(screen.getByText('立即选购')).toBeInTheDocument();
    });
  });

  it('should render category grid section', async () => {
    renderHome();

    await waitFor(() => {
      expect(screen.getByText('大类精选')).toBeInTheDocument();
    });
  });

  it('should render new arrivals section', async () => {
    renderHome();

    await waitFor(() => {
      expect(screen.getByText('新品速递')).toBeInTheDocument();
    });
  });

  it('should render product grid section', async () => {
    renderHome();

    await waitFor(() => {
      expect(screen.getByText('推荐集采物资')).toBeInTheDocument();
    });
  });

  it('should use decoration config when available', async () => {
    vi.mocked(api.get).mockResolvedValue({
      modules: [
        {
          type: 'hero_banner',
          id: 'test-hero',
          title: 'Hero',
          visible: true,
          config: {
            autoPlay: false,
            interval: 5,
            slides: [
              { id: 's1', image: '', title: '自定义标题', subtitle: '自定义描述', ctaText: '点击', ctaLink: { type: 'none', value: '' } },
            ],
          },
        },
      ],
    });

    renderHome();

    await waitFor(() => {
      expect(screen.getByText('自定义标题')).toBeInTheDocument();
      expect(screen.getByText('自定义描述')).toBeInTheDocument();
    });
  });

  it('should handle API errors gracefully and show default template', async () => {
    vi.mocked(api.get).mockRejectedValue(new Error('Network error'));

    renderHome();

    await waitFor(() => {
      // Falls back to default template
      expect(screen.getByText('企业采购季')).toBeInTheDocument();
    });
  });
});
