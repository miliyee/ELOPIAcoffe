import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image?: string;
  available: boolean;
  preparationTime?: number;
}

export interface MenuCategory {
  id: string;
  name: string;
  description?: string;
  items: MenuItem[];
}

interface MenuState {
  categories: MenuCategory[];
  menuItems: MenuItem[];

  getItemsByCategory: (categoryId: string) => MenuItem[];
  updateItem: (itemId: string, updates: Partial<MenuItem>) => void;
  loadMenu: () => Promise<void>;
}

const SAMPLE_MENU: MenuCategory[] = [
  {
    id: 'cat-1',
    name: 'አፍላፆ - Appetizers',
    description: 'Traditional Ethiopian appetizers',
    items: [
      {
        id: 'menu-1',
        name: 'ኢንጄራ - Injera',
        description: 'Sour fermented flatbread',
        price: 50,
        category: 'cat-1',
        available: true,
        preparationTime: 5,
      },
      {
        id: 'menu-2',
        name: 'ምስ ግርዖት - Misir Kik',
        description: 'Red lentil puree',
        price: 60,
        category: 'cat-1',
        available: true,
        preparationTime: 10,
      },
    ],
  },
  {
    id: 'cat-2',
    name: 'ሙሳ ተዛዩ - Meat Dishes',
    description: 'Authentic Ethiopian meat dishes',
    items: [
      {
        id: 'menu-3',
        name: 'ዶሮ ወት - Doro Wot',
        description: 'Spicy chicken stew',
        price: 120,
        category: 'cat-2',
        available: true,
        preparationTime: 20,
      },
      {
        id: 'menu-4',
        name: 'ጋብ ወት - Gab Wot',
        description: 'Lamb stew with herbs',
        price: 150,
        category: 'cat-2',
        available: true,
        preparationTime: 25,
      },
    ],
  },
  {
    id: 'cat-3',
    name: '음료 - Beverages',
    description: 'Coffee, tea, and soft drinks',
    items: [
      {
        id: 'menu-5',
        name: 'ቡና - Ethiopian Coffee',
        description: 'Traditional coffee ceremony',
        price: 40,
        category: 'cat-3',
        available: true,
        preparationTime: 10,
      },
      {
        id: 'menu-6',
        name: 'ሻይ - Tea',
        description: 'Herbal tea selection',
        price: 30,
        category: 'cat-3',
        available: true,
        preparationTime: 5,
      },
    ],
  },
  {
    id: 'cat-4',
    name: 'ንዋይ - Desserts',
    description: 'Sweet treats and pastries',
    items: [
      {
        id: 'menu-7',
        name: 'ልዕልና ዳቦ - Dabo',
        description: 'Ethiopian honey bread',
        price: 35,
        category: 'cat-4',
        available: true,
        preparationTime: 5,
      },
    ],
  },
];

export const useMenuStore = create<MenuState>()((set, get) => ({
  categories: SAMPLE_MENU,
  menuItems: SAMPLE_MENU.flatMap((cat) => cat.items),

  getItemsByCategory: (categoryId: string) => {
    const category = get().categories.find((cat) => cat.id === categoryId);
    return category?.items || [];
  },

  updateItem: (itemId: string, updates: Partial<MenuItem>) => {
    set((state) => ({
      categories: state.categories.map((cat) => ({
        ...cat,
        items: cat.items.map((item) =>
          item.id === itemId ? { ...item, ...updates } : item
        ),
      })),
      menuItems: state.menuItems.map((item) =>
        item.id === itemId ? { ...item, ...updates } : item
      ),
    }));

    AsyncStorage.setItem('menu', JSON.stringify(get().categories));
  },

  loadMenu: async () => {
    try {
      const stored = await AsyncStorage.getItem('menu');
      if (stored) {
        set({ categories: JSON.parse(stored) });
      }
    } catch (error) {
      console.error('Error loading menu:', error);
    }
  },
}));
