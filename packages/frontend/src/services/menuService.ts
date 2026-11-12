import { getApiClient } from './api';

// Menu data types (keep these)
export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  image: string;
  preparationTime: number;
  isAvailable: boolean;
  isVegetarian?: boolean;
  isSpicy?: boolean;
  rating?: number;
}

export interface MenuCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
}

// Local categories for UI (will also be available via API)
export const menuCategories: MenuCategory[] = [
  {
    id: 'appetizers',
    name: 'Appetizers',
    description: 'Exquisite starters to begin your culinary journey',
    icon: '🥂',
    color: 'bg-orange-50',
  },
  {
    id: 'salads',
    name: 'Salads',
    description: 'Fresh and elegant salad selections',
    icon: '🥗',
    color: 'bg-orange-50',
  },
  {
    id: 'mains',
    name: 'Main Courses',
    description: 'Premium signature dishes',
    icon: '🍽️',
    color: 'bg-red-50',
  },
  {
    id: 'seafood',
    name: 'Seafood',
    description: 'Premium fresh seafood delicacies',
    icon: '🦞',
    color: 'bg-orange-50',
  },
  {
    id: 'pasta',
    name: 'Pasta',
    description: 'Authentic Italian masterpieces',
    icon: '🍝',
    color: 'bg-orange-50',
  },
  {
    id: 'desserts',
    name: 'Desserts',
    description: 'Luxurious sweet endings',
    icon: '🍰',
    color: 'bg-orange-50',
  },
  {
    id: 'beverages',
    name: 'Beverages',
    description: 'Premium wines and beverages',
    icon: '🍷',
    color: 'bg-orange-50',
  },
];

// API-based menu service
export const menuAPI = {
  getCategories: async () => {
    try {
      const response = await getApiClient().get('/menu/categories');
      return response.data.data || menuCategories;
    } catch (error) {
      console.warn('Using local categories:', error);
      return menuCategories;
    }
  },

  getMenuItems: async (categoryId?: string) => {
    try {
      const response = await getApiClient().get('/menu/items', {
        params: categoryId ? { categoryId } : {},
      });
      return response.data.data || [];
    } catch (error) {
      console.warn('Error fetching menu items:', error);
      return [];
    }
  },

  getItemById: async (id: string) => {
    try {
      const response = await getApiClient().get(`/menu/items/${id}`);
      return response.data.data;
    } catch (error) {
      console.warn('Error fetching menu item:', error);
      return null;
    }
  },
};
