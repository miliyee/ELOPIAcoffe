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
    const savedUser = null /* REMOVED: Use API only */;
    const savedAccessToken = null /* REMOVED: Use API only */;
    const savedRefreshToken = null /* REMOVED: Use API only */;
    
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
    console.log('🔥🔥🔥 [AUTH-STORE] setUser called with RAW user:', JSON.stringify(user));
    
    // Map snake_case to camelCase for assignedKitchen
    if (user && user.assigned_kitchen) {
      user.assignedKitchen = user.assigned_kitchen;
      console.log('🔥🔥🔥 [AUTH-STORE] Mapped assigned_kitchen to assignedKitchen:', user.assignedKitchen);
    }
    console.log('🔥 [AUTH-STORE] setUser called, user:', user?.username, 'role:', user?.role, 'assignedKitchen:', user?.assignedKitchen);
    
    set({ user });
    // PERSIST: Save to localStorage
    if (user) {
      // REMOVED: Data syncs via MongoDB API);
      console.log('[AUTH STORE] 💾 Saved user to localStorage');
    } else {
      // REMOVED: Use API for data management
    }
  },

  setTokens: (tokens) => {
    set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
    // PERSIST: Save tokens to localStorage
    // REMOVED: Data syncs via MongoDB API
    if (tokens.refreshToken) {
      // REMOVED: Data syncs via MongoDB API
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
    // REMOVED: Use API for data management
    // REMOVED: Use API for data management
    // REMOVED: Use API for data management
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
