import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Search from '../Search/index';
import { productService } from '../../services/product';
import type { Product, PaginatedResult } from '../../types';

vi.mock('../../services/product', () => ({
  productService: {
    getProducts: vi.fn(),
  },
}));

vi.mock('../../components/ProductCard', () => ({
  default: ({ product }: { product: Product }) => (
    <div data-testid={`product-card-${product.id}`}>{product.name}</div>
  ),
}));

vi.mock('../../components/ui/Icon', () => ({
  Icon: ({ name }: { name: string }) => <span data-testid={`icon-${name}`} />,
}));

vi.mock('../../components/ui/Pagination', () => ({
  Pagination: ({ current, onChange }: any) => (
    <div data-testid="pagination">
      <span>Page {current}</span>
      <button onClick={() => onChange(current + 1)}>Next</button>
    </div>
  ),
}));

const createMockResult = (items: Partial<Product>[], total?: number): PaginatedResult<Product> => ({
  items: items.map((item, i) => ({
    id: item.id || `p${i + 1}`,
    name: item.name || `Product ${i + 1}`,
    description: '',
    price: item.price || 100,
    images: ['img.jpg'],
    category: '服装',
    categoryId: '1',
    tags: [],
    sales: 100,
    stock: 50,
    skus: [],
    specs: [],
    details: '',
    createdAt: '2026-01-01',
    ...item,
  })) as Product[],
  total: total ?? items.length,
  page: 1,
  pageSize: 15,
  totalPages: Math.ceil((total ?? items.length) / 15),
});

describe('Search Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should show loading state initially', () => {
    vi.mocked(productService.getProducts).mockReturnValue(new Promise(() => {}));

    render(
      <MemoryRouter initialEntries={['/search?keyword=test']}>
        <Search />
      </MemoryRouter>
    );

    const spinner = document.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('should display search results', async () => {
    const mockResult = createMockResult([
      { id: 'p1', name: 'Wool Coat' },
      { id: 'p2', name: 'Cotton Shirt' },
    ]);
    vi.mocked(productService.getProducts).mockResolvedValue(mockResult);

    render(
      <MemoryRouter initialEntries={['/search?keyword=test']}>
        <Search />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Wool Coat')).toBeInTheDocument();
      expect(screen.getByText('Cotton Shirt')).toBeInTheDocument();
    });
  });

  it('should display keyword in search results title', async () => {
    vi.mocked(productService.getProducts).mockResolvedValue(createMockResult([{ name: 'A' }], 1));

    render(
      <MemoryRouter initialEntries={['/search?keyword=羊绒']}>
        <Search />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/搜索结果/)).toBeInTheDocument();
      expect(screen.getByText(/共 1 件商品/)).toBeInTheDocument();
    });
  });

  it('should show "全部商品" when no keyword', async () => {
    vi.mocked(productService.getProducts).mockResolvedValue(createMockResult([{ name: 'A' }]));

    render(
      <MemoryRouter initialEntries={['/search']}>
        <Search />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('全部商品')).toBeInTheDocument();
    });
  });

  it('should show empty state when no products found', async () => {
    vi.mocked(productService.getProducts).mockResolvedValue(createMockResult([], 0));

    render(
      <MemoryRouter initialEntries={['/search?keyword=xyz']}>
        <Search />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('没有找到相关商品')).toBeInTheDocument();
    });
  });

  it('should show pagination when total exceeds pageSize', async () => {
    vi.mocked(productService.getProducts).mockResolvedValue(
      createMockResult(
        Array.from({ length: 15 }, (_, i) => ({ id: `p${i}`, name: `Product ${i}` })),
        30
      )
    );

    render(
      <MemoryRouter initialEntries={['/search']}>
        <Search />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('pagination')).toBeInTheDocument();
    });
  });

  it('should not show pagination when total is within pageSize', async () => {
    vi.mocked(productService.getProducts).mockResolvedValue(createMockResult([{ name: 'A' }], 5));

    render(
      <MemoryRouter initialEntries={['/search']}>
        <Search />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('A')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('pagination')).not.toBeInTheDocument();
  });

  it('should call getProducts with correct params', async () => {
    vi.mocked(productService.getProducts).mockResolvedValue(createMockResult([]));

    render(
      <MemoryRouter initialEntries={['/search?keyword=test&sortBy=price_asc&page=2']}>
        <Search />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(productService.getProducts).toHaveBeenCalledWith({
        keyword: 'test',
        categoryId: undefined,
        sortBy: 'price_asc',
        page: 2,
        pageSize: 15,
      });
    });
  });

  it('should handle search input and trigger search', async () => {
    vi.mocked(productService.getProducts).mockResolvedValue(createMockResult([]));

    render(
      <MemoryRouter initialEntries={['/search']}>
        <Search />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(document.querySelector('.animate-spin')).not.toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText('搜索商品...');
    fireEvent.change(input, { target: { value: '新搜索' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => {
      expect(productService.getProducts).toHaveBeenCalledWith(
        expect.objectContaining({ keyword: '新搜索' })
      );
    });
  });

  it('should handle sort change via CustomSelect', async () => {
    vi.mocked(productService.getProducts).mockResolvedValue(createMockResult([{ name: 'A' }]));

    render(
      <MemoryRouter initialEntries={['/search']}>
        <Search />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('A')).toBeInTheDocument();
    });

    // CustomSelect renders a button with the selected label
    const sortButton = screen.getByLabelText('排序方式');
    fireEvent.click(sortButton);

    // Click the "价格降序" option
    await waitFor(() => {
      expect(screen.getByText('价格降序')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('价格降序'));

    await waitFor(() => {
      expect(productService.getProducts).toHaveBeenCalledWith(
        expect.objectContaining({ sortBy: 'price_desc' })
      );
    });
  });

  it('should handle API errors gracefully', async () => {
    vi.mocked(productService.getProducts).mockRejectedValue(new Error('Network Error'));

    render(
      <MemoryRouter initialEntries={['/search']}>
        <Search />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('没有找到相关商品')).toBeInTheDocument();
    });
  });
});
