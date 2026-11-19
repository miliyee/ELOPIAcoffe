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
  updateLastActivity: () => void;
}

// Session timeout: 3 hours in milliseconds
const SESSION_TIMEOUT = 3 * 60 * 60 * 1000; // 3 hours

// Check if session is still valid (within 3 hours)
const isSessionValid = (): boolean => {
  try {
    const lastActivity = localStorage.getItem('auth_last_activity');
    if (!lastActivity) return false;
    
    const lastActivityTime = parseInt(lastActivity, 10);
    const now = Date.now();
    const timeDiff = now - lastActivityTime;
    
    const isValid = timeDiff < SESSION_TIMEOUT;
    
    if (!isValid) {
      console.log('[AUTH STORE] ⏰ Session expired (3 hours passed)');
    } else {
      const remainingMinutes = Math.floor((SESSION_TIMEOUT - timeDiff) / 1000 / 60);
      console.log(`[AUTH STORE] ✓ Session valid (${remainingMinutes} minutes remaining)`);
    }
    
    return isValid;
  } catch (err) {
    console.error('[AUTH STORE] Error checking session validity:', err);
    return false;
  }
};

// ULTRA AGGRESSIVE: Load from localStorage on initialization
const loadInitialState = () => {
  try {
    const savedUser = localStorage.getItem('auth_user');
    const savedAccessToken = localStorage.getItem('auth_access_token');
    const savedRefreshToken = localStorage.getItem('auth_refresh_token');
    
    if (savedUser && savedAccessToken) {
      // Check if session is still valid (within 3 hours)
      if (!isSessionValid()) {
        console.log('[AUTH STORE] 🚫 Session expired, clearing data');
        localStorage.removeItem('auth_user');
        localStorage.removeItem('auth_access_token');
        localStorage.removeItem('auth_refresh_token');
        localStorage.removeItem('auth_last_activity');
        return {
          user: null,
          accessToken: null,
          refreshToken: null,
        };
      }
      
      console.log('[AUTH STORE] 🔐 Restored session from localStorage');
      // Update last activity on restore
      localStorage.setItem('auth_last_activity', Date.now().toString());
      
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
    // PERSIST: Save to localStorage with timestamp
    if (user) {
      localStorage.setItem('auth_user', JSON.stringify(user));
      localStorage.setItem('auth_last_activity', Date.now().toString());
      console.log('[AUTH STORE] 💾 Saved user to localStorage with timestamp');
    } else {
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_last_activity');
    }
  },

  setTokens: (tokens) => {
    set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
    // PERSIST: Save tokens to localStorage with timestamp
    localStorage.setItem('auth_access_token', tokens.accessToken);
    if (tokens.refreshToken) {
      localStorage.setItem('auth_refresh_token', tokens.refreshToken);
    }
    localStorage.setItem('auth_last_activity', Date.now().toString());
    console.log('[AUTH STORE] 💾 Saved tokens to localStorage with timestamp');
  },

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  logout: () => {
    const state = get();
    
    // 🎯 Record exit time before logging out
    // ✅ ONLY RECORD FOR: waiter, cashier, kitchen1, kitchen2, finance
    // ❌ DO NOT RECORD FOR: admin
    if (state.user) {
      const allowedRoles = ['waiter', 'cashier', 'kitchen', 'finance'];
      if (allowedRoles.includes(state.user.role)) {
        try {
          // Dynamic import to avoid circular dependency
          import('../services/attendanceService').then(({ recordExitTime }) => {
            const userName = state.user!.firstName 
              ? `${state.user!.firstName} ${state.user!.lastName || ''}`.trim()
              : state.user!.username;
            console.log(`[ATTENDANCE] 🎯 Recording exit for ${state.user!.role}: ${userName}`);
            recordExitTime(state.user!.id, userName);
          });
          
          // Also record in autoAttendance for checkout time
          import('../services/autoAttendance').then(({ recordCheckoutOnLogout }) => {
            const userName = state.user!.firstName 
              ? `${state.user!.firstName} ${state.user!.lastName || ''}`.trim()
              : state.user!.username;
            recordCheckoutOnLogout(state.user!.id, userName).catch(err =>
              console.error('[ATTENDANCE] Failed to record checkout:', err)
            );
          });
        } catch (error) {
          console.error('[LOGOUT] Failed to record exit time:', error);
        }
      } else {
        console.log(`[ATTENDANCE] ⏭️ Skipping exit record for ${state.user.role} (admin not tracked)`);
      }
    }
    
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      error: null,
    });
    // CLEAR: Remove from localStorage
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_access_token');
    localStorage.removeItem('auth_refresh_token');
    localStorage.removeItem('auth_last_activity');
    console.log('[AUTH STORE] 🚪 Cleared session from localStorage');
  },

  loadFromStorage: () => {
    const state = loadInitialState();
    set(state);
  },

  updateLastActivity: () => {
    localStorage.setItem('auth_last_activity', Date.now().toString());
  },

  isAuthenticated: () => {
    const { accessToken } = get();
    
    // Check if we have a token
    if (!accessToken) {
      return false;
    }
    
    // Check if session is still valid (within 3 hours)
    if (!isSessionValid()) {
      console.log('[AUTH STORE] ⏰ Session expired, logging out');
      get().logout();
      return false;
    }
    
    return true;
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
