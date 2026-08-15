import { create } from 'zustand';
import { User, AuthToken } from '../types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;

  setUser: (user: User | null) => void;
  setTokens: (tokens: AuthToken) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
  isAdmin: () => boolean;
  isKitchen: () => boolean;
  isWaiter: () => boolean;
  isFinance: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isLoading: false,
  error: null,

  setUser: (user) => set({ user }),

  setTokens: (tokens) =>
    set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    }),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  logout: () =>
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      error: null,
    }),

  isAuthenticated: () => {
    const { accessToken } = get();
    return !!accessToken;
  },

  isAdmin: () => {
    const { user } = get();
    return user?.role === 'admin';
  },

  isKitchen: () => {
    const { user } = get();
    return user?.role === 'kitchen';
  },

  isWaiter: () => {
    const { user } = get();
    return user?.role === 'waiter' || user?.role === 'host';
  },

  isFinance: () => {
    const { user } = get();
    return user?.role === 'finance';
  },
}));
