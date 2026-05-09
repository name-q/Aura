import { describe, it, expect, vi, beforeEach } from 'vitest';
import { productService } from '../product';
import api from '../api';

// Mock the api module
vi.mock('../api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockedApi = vi.mocked(api);

describe('productService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getBanners', () => {
    it('should return banners when API returns a normal array', async () => {
      const mockBanners = [
        { id: '1', image: 'img1.jpg', title: 'Banner 1' },
        { id: '2', image: 'img2.jpg', title: 'Banner 2' },
      ];
      mockedApi.get.mockResolvedValue(mockBanners);

      const result = await productService.getBanners();
      expect(result).toEqual(mockBanners);
      expect(mockedApi.get).toHaveBeenCalledWith('/banners');
    });

    it('should extract data from wrapped object { data: [...] }', async () => {
      const mockBanners = [{ id: '1', image: 'img1.jpg', title: 'Banner 1' }];
      mockedApi.get.mockResolvedValue({ data: mockBanners });

      const result = await productService.getBanners();
      expect(result).toEqual(mockBanners);
    });

    it('should return empty array when API returns null', async () => {
      mockedApi.get.mockResolvedValue(null);

      const result = await productService.getBanners();
      expect(result).toEqual([]);
    });

    it('should return empty array when API returns undefined', async () => {
      mockedApi.get.mockResolvedValue(undefined);

      const result = await productService.getBanners();
      expect(result).toEqual([]);
    });

    it('should return mock data when API throws an error', async () => {
      mockedApi.get.mockRejectedValue(new Error('Network Error'));

      const result = await productService.getBanners();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toHaveProperty('id');
      expect(result[0]).toHaveProperty('image');
      expect(result[0]).toHaveProperty('title');
    });
  });

  describe('getCategories', () => {
    it('should return categories when API returns a normal array', async () => {
      const mockCategories = [
        { id: '1', name: '服装', icon: '👔' },
        { id: '2', name: '鞋靴', icon: '👟' },
      ];
      mockedApi.get.mockResolvedValue(mockCategories);

      const result = await productService.getCategories();
      expect(result).toEqual(mockCategories);
      expect(mockedApi.get).toHaveBeenCalledWith('/categories');
    });

    it('should extract data from wrapped object { items: [...] }', async () => {
      const mockCategories = [{ id: '1', name: '服装', icon: '👔' }];
      mockedApi.get.mockResolvedValue({ items: mockCategories });

      const result = await productService.getCategories();
      expect(result).toEqual(mockCategories);
    });

    it('should return empty array when API returns null', async () => {
      mockedApi.get.mockResolvedValue(null);

      const result = await productService.getCategories();
      expect(result).toEqual([]);
    });

    it('should return mock data when API throws an error', async () => {
      mockedApi.get.mockRejectedValue(new Error('Server Error'));

      const result = await productService.getCategories();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toHaveProperty('id');
      expect(result[0]).toHaveProperty('name');
    });
  });

  describe('getProducts', () => {
    const defaultParams = { page: 1, pageSize: 12 };

    it('should return paginated result when API returns valid data', async () => {
      const mockResult = {
        items: [{ id: '1', name: 'Product 1', price: 100 }],
        total: 1,
        page: 1,
        pageSize: 12,
        totalPages: 1,
      };
      mockedApi.get.mockResolvedValue(mockResult);

      const result = await productService.getProducts(defaultParams);
      expect(result).toEqual(mockResult);
      expect(mockedApi.get).toHaveBeenCalledWith('/products', { params: defaultParams });
    });

    it('should handle API returning null gracefully', async () => {
      mockedApi.get.mockResolvedValue(null);

      const result = await productService.getProducts(defaultParams);
      expect(result).toHaveProperty('items');
      expect(Array.isArray(result.items)).toBe(true);
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('page');
    });

    it('should return mock data with filtering when API throws', async () => {
      mockedApi.get.mockRejectedValue(new Error('Network Error'));

      const result = await productService.getProducts({
        keyword: '羊绒',
        page: 1,
        pageSize: 12,
      });
      expect(Array.isArray(result.items)).toBe(true);
      // Should filter by keyword
      result.items.forEach((item) => {
        expect(item.name.toLowerCase()).toContain('羊绒');
      });
    });

    it('should sort by price ascending when API throws', async () => {
      mockedApi.get.mockRejectedValue(new Error('Network Error'));

      const result = await productService.getProducts({
        sortBy: 'price_asc',
        page: 1,
        pageSize: 12,
      });
      for (let i = 1; i < result.items.length; i++) {
        expect(result.items[i].price).toBeGreaterThanOrEqual(result.items[i - 1].price);
      }
    });

    it('should sort by price descending when API throws', async () => {
      mockedApi.get.mockRejectedValue(new Error('Network Error'));

      const result = await productService.getProducts({
        sortBy: 'price_desc',
        page: 1,
        pageSize: 12,
      });
      for (let i = 1; i < result.items.length; i++) {
        expect(result.items[i].price).toBeLessThanOrEqual(result.items[i - 1].price);
      }
    });

    it('should paginate correctly when API throws', async () => {
      mockedApi.get.mockRejectedValue(new Error('Network Error'));

      const result = await productService.getProducts({
        page: 2,
        pageSize: 5,
      });
      expect(result.items.length).toBeLessThanOrEqual(5);
      expect(result.page).toBe(2);
      expect(result.pageSize).toBe(5);
    });

    it('should filter by price range when API throws', async () => {
      mockedApi.get.mockRejectedValue(new Error('Network Error'));

      const result = await productService.getProducts({
        minPrice: 500,
        maxPrice: 1000,
        page: 1,
        pageSize: 50,
      });
      result.items.forEach((item) => {
        expect(item.price).toBeGreaterThanOrEqual(500);
        expect(item.price).toBeLessThanOrEqual(1000);
      });
    });
  });

  describe('getProductById', () => {
    it('should return product when API returns valid data', async () => {
      const mockProduct = { id: '1', name: 'Test Product', price: 100 };
      mockedApi.get.mockResolvedValue(mockProduct);

      const result = await productService.getProductById('1');
      expect(result).toEqual(mockProduct);
      expect(mockedApi.get).toHaveBeenCalledWith('/products/1');
    });

    it('should unwrap nested data object', async () => {
      const mockProduct = { id: '1', name: 'Test Product', price: 100 };
      mockedApi.get.mockResolvedValue({ data: mockProduct });

      const result = await productService.getProductById('1');
      expect(result).toEqual(mockProduct);
    });

    it('should return null when API returns null', async () => {
      mockedApi.get.mockResolvedValue(null);

      const result = await productService.getProductById('nonexistent');
      expect(result).toBeNull();
    });

    it('should return null when API returns an array', async () => {
      mockedApi.get.mockResolvedValue([]);

      const result = await productService.getProductById('1');
      expect(result).toBeNull();
    });

    it('should return mock product when API throws and id exists', async () => {
      mockedApi.get.mockRejectedValue(new Error('Not Found'));

      const result = await productService.getProductById('product-1');
      expect(result).not.toBeNull();
      expect(result?.id).toBe('product-1');
    });

    it('should return null when API throws and id does not exist in mock', async () => {
      mockedApi.get.mockRejectedValue(new Error('Not Found'));

      const result = await productService.getProductById('nonexistent-id');
      expect(result).toBeNull();
    });
  });

  describe('getHotProducts', () => {
    it('should return products when API returns a normal array', async () => {
      const mockProducts = [
        { id: '1', name: 'Hot 1', sales: 5000 },
        { id: '2', name: 'Hot 2', sales: 4000 },
      ];
      mockedApi.get.mockResolvedValue(mockProducts);

      const result = await productService.getHotProducts();
      expect(result).toEqual(mockProducts);
      expect(mockedApi.get).toHaveBeenCalledWith('/products/hot');
    });

    it('should extract from wrapped object', async () => {
      const mockProducts = [{ id: '1', name: 'Hot 1', sales: 5000 }];
      mockedApi.get.mockResolvedValue({ data: mockProducts });

      const result = await productService.getHotProducts();
      expect(result).toEqual(mockProducts);
    });

    it('should return empty array when API returns null', async () => {
      mockedApi.get.mockResolvedValue(null);

      const result = await productService.getHotProducts();
      expect(result).toEqual([]);
    });

    it('should return mock hot products sorted by sales when API throws', async () => {
      mockedApi.get.mockRejectedValue(new Error('Error'));

      const result = await productService.getHotProducts();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeLessThanOrEqual(8);
      // Should be sorted by sales descending
      for (let i = 1; i < result.length; i++) {
        expect(result[i].sales).toBeLessThanOrEqual(result[i - 1].sales);
      }
    });
  });

  describe('getNewProducts', () => {
    it('should return products when API returns a normal array', async () => {
      const mockProducts = [
        { id: '1', name: 'New 1', createdAt: '2024-01-01' },
        { id: '2', name: 'New 2', createdAt: '2024-01-02' },
      ];
      mockedApi.get.mockResolvedValue(mockProducts);

      const result = await productService.getNewProducts();
      expect(result).toEqual(mockProducts);
      expect(mockedApi.get).toHaveBeenCalledWith('/products/new');
    });

    it('should return empty array when API returns undefined', async () => {
      mockedApi.get.mockResolvedValue(undefined);

      const result = await productService.getNewProducts();
      expect(result).toEqual([]);
    });

    it('should return mock new products sorted by date when API throws', async () => {
      mockedApi.get.mockRejectedValue(new Error('Error'));

      const result = await productService.getNewProducts();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeLessThanOrEqual(8);
      // Should be sorted by createdAt descending
      for (let i = 1; i < result.length; i++) {
        expect(new Date(result[i].createdAt).getTime()).toBeLessThanOrEqual(
          new Date(result[i - 1].createdAt).getTime()
        );
      }
    });
  });
});
