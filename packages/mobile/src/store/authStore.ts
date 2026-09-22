import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'waiter' | 'kitchen' | 'finance' | 'host' | 'customer';
  restaurantId: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User, token: string) => Promise<void>;
  loadStoredAuth: () => Promise<void>;
}

const DEMO_USERS: Record<string, { password: string; user: Omit<User, 'id'> }> = {
  'admin@restaurant.com': {
    password: 'admin',
    user: {
      name: 'Admin User',
      email: 'admin@restaurant.com',
      role: 'admin',
      restaurantId: 'rest-001',
    },
  },
  'waiter1@restaurant.com': {
    password: 'waiter1',
    user: {
      name: 'Waiter One',
      email: 'waiter1@restaurant.com',
      role: 'waiter',
      restaurantId: 'rest-001',
    },
  },
  'waiter2@restaurant.com': {
    password: 'waiter2',
    user: {
      name: 'Waiter Two',
      email: 'waiter2@restaurant.com',
      role: 'waiter',
      restaurantId: 'rest-001',
    },
  },
  'kitchen@restaurant.com': {
    password: 'kitchen',
    user: {
      name: 'Kitchen Staff',
      email: 'kitchen@restaurant.com',
      role: 'kitchen',
      restaurantId: 'rest-001',
    },
  },
  'finance@restaurant.com': {
    password: 'finance',
    user: {
      name: 'Finance Manager',
      email: 'finance@restaurant.com',
      role: 'finance',
      restaurantId: 'rest-001',
    },
  },
};

export const useAuthStore = create<AuthState>()(
  (set) => ({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true,

    login: async (email: string, password: string) => {
      try {
        const userCreds = DEMO_USERS[email];
        if (!userCreds || userCreds.password !== password) {
          throw new Error('Invalid credentials');
        }

        const user: User = {
          id: `user-${Date.now()}`,
          ...userCreds.user,
        };

        const token = `token-${Date.now()}`;
        await AsyncStorage.setItem(
          'auth',
          JSON.stringify({
            user,
            token,
            timestamp: Date.now(),
          })
        );

        set({ user, token, isAuthenticated: true });
      } catch (error) {
        throw error;
      }
    },

    logout: async () => {
      await AsyncStorage.removeItem('auth');
      set({ user: null, token: null, isAuthenticated: false });
    },

    setUser: async (user: User, token: string) => {
      await AsyncStorage.setItem(
        'auth',
        JSON.stringify({
          user,
          token,
          timestamp: Date.now(),
        })
      );
      set({ user, token, isAuthenticated: true });
    },

    loadStoredAuth: async () => {
      try {
        const stored = await AsyncStorage.getItem('auth');
        if (stored) {
          const { user, token } = JSON.parse(stored);
          set({ user, token, isAuthenticated: true, isLoading: false });
        } else {
          set({ isLoading: false });
        }
      } catch (error) {
        console.error('Error loading auth:', error);
        set({ isLoading: false });
      }
    },
  })
);
