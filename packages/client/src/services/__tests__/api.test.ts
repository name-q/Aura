import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// We need to test the interceptors behavior, so we test the module directly
// by creating a fresh instance for each test scenario

describe('API Service - Interceptors', () => {
  let originalLocation: Location;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    originalLocation = window.location;
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      writable: true,
    });
  });

  describe('Request Interceptor', () => {
    it('should add Authorization header when token exists', async () => {
      localStorage.setItem('aura_token', 'test-token-123');

      // Re-import to get fresh module
      vi.resetModules();
      const { default: api } = await import('../api');

      // Create a mock adapter
      const mockAdapter = vi.fn().mockResolvedValue({
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      });
      api.defaults.adapter = mockAdapter;

      await api.get('/test');

      expect(mockAdapter).toHaveBeenCalled();
      const requestConfig = mockAdapter.mock.calls[0][0];
      expect(requestConfig.headers.Authorization).toBe('Bearer test-token-123');
    });

    it('should not add Authorization header when no token', async () => {
      localStorage.removeItem('aura_token');

      vi.resetModules();
      const { default: api } = await import('../api');

      const mockAdapter = vi.fn().mockResolvedValue({
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      });
      api.defaults.adapter = mockAdapter;

      await api.get('/test');

      expect(mockAdapter).toHaveBeenCalled();
      const requestConfig = mockAdapter.mock.calls[0][0];
      expect(requestConfig.headers.Authorization).toBeUndefined();
    });
  });

  describe('Response Interceptor', () => {
    it('should unwrap backend response format { code, data, message }', async () => {
      vi.resetModules();
      const { default: api } = await import('../api');

      const mockData = { id: 1, name: 'test' };
      const mockAdapter = vi.fn().mockResolvedValue({
        data: { code: 0, data: mockData, message: 'success' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      });
      api.defaults.adapter = mockAdapter;

      const result = await api.get('/test');
      expect(result).toEqual(mockData);
    });

    it('should return raw data when not in wrapped format', async () => {
      vi.resetModules();
      const { default: api } = await import('../api');

      const mockData = [1, 2, 3];
      const mockAdapter = vi.fn().mockResolvedValue({
        data: mockData,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      });
      api.defaults.adapter = mockAdapter;

      const result = await api.get('/test');
      expect(result).toEqual(mockData);
    });

    it('should remove token and redirect on 401 error', async () => {
      localStorage.setItem('aura_token', 'expired-token');

      // Mock window.location with pathname
      const mockLocation = { href: '', pathname: '/dashboard' } as Location;
      Object.defineProperty(window, 'location', {
        value: mockLocation,
        writable: true,
      });

      vi.resetModules();
      const { default: api } = await import('../api');

      const mockAdapter = vi.fn().mockRejectedValue({
        response: {
          status: 401,
          data: { message: 'Unauthorized' },
        },
      });
      api.defaults.adapter = mockAdapter;

      await expect(api.get('/test')).rejects.toBeDefined();
      expect(localStorage.getItem('aura_token')).toBeNull();
      expect(mockLocation.href).toBe('/login');
    });

    it('should not redirect on 401 when already on auth page', async () => {
      localStorage.setItem('aura_token', 'expired-token');

      // Mock window.location on login page
      const mockLocation = { href: '', pathname: '/login' } as Location;
      Object.defineProperty(window, 'location', {
        value: mockLocation,
        writable: true,
      });

      vi.resetModules();
      const { default: api } = await import('../api');

      const mockAdapter = vi.fn().mockRejectedValue({
        response: {
          status: 401,
          data: { message: 'Unauthorized' },
        },
      });
      api.defaults.adapter = mockAdapter;

      await expect(api.get('/test')).rejects.toBeDefined();
      expect(localStorage.getItem('aura_token')).toBeNull();
      // Should NOT redirect since we're already on login
      expect(mockLocation.href).toBe('');
    });

    it('should reject with error data on non-401 errors', async () => {
      vi.resetModules();
      const { default: api } = await import('../api');

      const errorData = { message: 'Server Error', code: 500 };
      const mockAdapter = vi.fn().mockRejectedValue({
        response: {
          status: 500,
          data: errorData,
        },
      });
      api.defaults.adapter = mockAdapter;

      await expect(api.get('/test')).rejects.toEqual(errorData);
    });
  });
});
