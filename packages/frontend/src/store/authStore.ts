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
  loadFromStorage: () => void;
}

// ULTRA AGGRESSIVE: Load from localStorage on initialization
const loadInitialState = () => {
  try {
    const savedUser = localStorage.getItem('auth-user');
    const savedAccessToken = localStorage.getItem('auth-accessToken');
    const savedRefreshToken = localStorage.getItem('auth-refreshToken');
    
    if (savedUser && savedAccessToken) {
      console.log('[AUTH STORE] 🔐 Restored session from localStorage');
      return {
        user: JSON.parse(savedUser),
        accessToken: savedAccessToken,
        refreshToken: savedRefreshToken,
      };
    }
  } catch (err) {
    console.error('[AUTH STORE] Failed to load from localStorage:', err);
  }
  
  return {
    user: null,
    accessToken: null,
    refreshToken: null,
  };
};

const initialState = loadInitialState();

export const useAuthStore = create<AuthState>((set, get) => ({
  user: initialState.user,
  accessToken: initialState.accessToken,
  refreshToken: initialState.refreshToken,
  isLoading: false,
  error: null,

  setUser: (user) => {
    set({ user });
    // PERSIST: Save to localStorage
    if (user) {
      localStorage.setItem('auth-user', JSON.stringify(user));
      console.log('[AUTH STORE] 💾 Saved user to localStorage');
    } else {
      localStorage.removeItem('auth-user');
    }
  },

  setTokens: (tokens) => {
    set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
    // PERSIST: Save tokens to localStorage
    localStorage.setItem('auth-accessToken', tokens.accessToken);
    if (tokens.refreshToken) {
      localStorage.setItem('auth-refreshToken', tokens.refreshToken);
    }
    console.log('[AUTH STORE] 💾 Saved tokens to localStorage');
  },

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  logout: () => {
    const state = get();
    
    // Record checkout before logging out
    if (state.user) {
      try {
        // Dynamic import to avoid circular dependency
        import('../services/autoAttendance').then(({ recordCheckoutOnLogout }) => {
          recordCheckoutOnLogout(state.user!.id, state.user!.username);
        });
      } catch (error) {
        console.error('[LOGOUT] Failed to record checkout:', error);
      }
    }
    
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      error: null,
    });
    // CLEAR: Remove from localStorage
    localStorage.removeItem('auth-user');
    localStorage.removeItem('auth-accessToken');
    localStorage.removeItem('auth-refreshToken');
    console.log('[AUTH STORE] 🚪 Cleared session from localStorage');
  },

  loadFromStorage: () => {
    const state = loadInitialState();
    set(state);
  },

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
