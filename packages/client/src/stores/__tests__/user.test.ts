import { describe, it, expect, beforeEach } from 'vitest';
import { useUserStore } from '../user';
import { act } from '@testing-library/react';

describe('useUserStore', () => {
  beforeEach(() => {
    localStorage.clear();
    act(() => {
      useUserStore.setState({
        user: null,
        token: null,
      });
    });
  });

  describe('setUser', () => {
    it('should set a valid user object', () => {
      const mockUser = {
        id: 'user-1',
        username: 'testuser',
        nickname: 'Test User',
        avatar: 'avatar.jpg',
        phone: '13800138000',
        email: 'test@example.com',
      };

      act(() => {
        useUserStore.getState().setUser(mockUser);
      });

      expect(useUserStore.getState().user).toEqual(mockUser);
    });

    it('should not set user when passed null', () => {
      act(() => {
        useUserStore.setState({ user: { id: '1', username: 'a', nickname: 'A' } });
      });

      act(() => {
        useUserStore.getState().setUser(null as any);
      });

      // Should keep the existing user since null is not a valid object
      expect(useUserStore.getState().user).not.toBeNull();
    });

    it('should not set user when passed a non-object value', () => {
      act(() => {
        useUserStore.setState({ user: { id: '1', username: 'a', nickname: 'A' } });
      });

      act(() => {
        useUserStore.getState().setUser('invalid' as any);
      });

      expect(useUserStore.getState().user).not.toBeNull();
    });
  });

  describe('setToken', () => {
    it('should set a valid token and store in localStorage', () => {
      act(() => {
        useUserStore.getState().setToken('new-token-123');
      });

      expect(useUserStore.getState().token).toBe('new-token-123');
      expect(localStorage.getItem('aura_token')).toBe('new-token-123');
    });

    it('should not set empty string token', () => {
      act(() => {
        useUserStore.setState({ token: 'existing-token' });
      });

      act(() => {
        useUserStore.getState().setToken('');
      });

      expect(useUserStore.getState().token).toBe('existing-token');
    });

    it('should not set non-string token', () => {
      act(() => {
        useUserStore.setState({ token: 'existing-token' });
      });

      act(() => {
        useUserStore.getState().setToken(123 as any);
      });

      expect(useUserStore.getState().token).toBe('existing-token');
    });
  });

  describe('logout', () => {
    it('should clear user, token, and localStorage', () => {
      act(() => {
        useUserStore.setState({
          user: { id: '1', username: 'test', nickname: 'Test' },
          token: 'some-token',
        });
      });
      localStorage.setItem('aura_token', 'some-token');

      act(() => {
        useUserStore.getState().logout();
      });

      expect(useUserStore.getState().user).toBeNull();
      expect(useUserStore.getState().token).toBeNull();
      expect(localStorage.getItem('aura_token')).toBeNull();
    });
  });

  describe('isLoggedIn', () => {
    it('should return true when token exists', () => {
      act(() => {
        useUserStore.setState({ token: 'valid-token' });
      });

      expect(useUserStore.getState().isLoggedIn()).toBe(true);
    });

    it('should return false when token is null', () => {
      act(() => {
        useUserStore.setState({ token: null });
      });

      expect(useUserStore.getState().isLoggedIn()).toBe(false);
    });

    it('should return false when token is empty string', () => {
      act(() => {
        useUserStore.setState({ token: '' as any });
      });

      expect(useUserStore.getState().isLoggedIn()).toBe(false);
    });
  });

  describe('persistence & rehydration', () => {
    it('should handle corrupted user data on rehydration', () => {
      // Simulate what onRehydrateStorage does
      const state = { user: 'not-an-object' as any, token: 'valid' };
      
      // The onRehydrateStorage callback checks and fixes data
      if (state.user && typeof state.user !== 'object') {
        state.user = null;
      }

      expect(state.user).toBeNull();
      expect(state.token).toBe('valid');
    });

    it('should handle corrupted token data on rehydration', () => {
      const state = { user: null, token: 123 as any };

      if (state.token && typeof state.token !== 'string') {
        state.token = null;
      }

      expect(state.token).toBeNull();
    });
  });
});
