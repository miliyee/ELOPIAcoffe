import { API_ENDPOINTS } from '../config/api';
import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import elopiaLogoPng from '../assets/elopia-logo.png';

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  rating?: number;
  preparationTime?: number;
  isAvailable?: boolean;
  isVegetarian?: boolean;
  isSpicy?: boolean;
  options?: string; // 🔥 NEW: Comma-separated options (e.g., "White, Medium, Black")
}

interface MenuContextType {
  items: MenuItem[];
  loading: boolean;
  addItem: (item: MenuItem) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  updateItem: (id: string, item: Partial<MenuItem>) => Promise<void>;
  getItemsByCategory: (categoryId: string) => MenuItem[];
  refreshItems: () => Promise<void>;
}

const MenuContext = createContext<MenuContextType | undefined>(undefined);

export const MenuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // 🔥 AGGRESSIVE FIX: Fetch items from MongoDB API ONLY
  const fetchItems = async () => {
    try {
      console.log('🔥 [MenuContext] Fetching items from API');
      const response = await axios.get(API_ENDPOINTS.menuItems);
      
      if (response.data.success) {
        const fetchedItems = response.data.data || [];
        console.log('✅ [MenuContext] Loaded from MongoDB:', fetchedItems.length, 'items');
        
        // 🔥🔥🔥 DEBUG: Log first 3 items to check options field
        console.log('🔍🔍🔍 [MenuContext] First 3 items sample:', fetchedItems.slice(0, 3));
        const itemsWithOptions = fetchedItems.filter((item: any) => item.options && item.options.trim());
        console.log('🔍🔍🔍 [MenuContext] Items WITH options:', itemsWithOptions.length);
        if (itemsWithOptions.length > 0) {
          console.log('🔍🔍🔍 [MenuContext] Items with options:', itemsWithOptions.map((i: any) => ({ name: i.name, options: i.options })));
        }
        
        setItems(fetchedItems);
      } else {
        console.error('❌ [MenuContext] API returned success:false');
        setItems([]);
      }
    } catch (error) {
      console.error('❌ [MenuContext] Error fetching items:', error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  // 🔥 Load items on mount
  useEffect(() => {
    console.log('🚀 [MenuContext] Component mounted - fetching from API');
    fetchItems();
    
    // Smart polling: 15s active, 60s when hidden
    let interval: NodeJS.Timeout;
    let isTabVisible = true;
    
    const startPolling = () => {
      const pollInterval = isTabVisible ? 15000 : 60000; // 15s / 60s
      interval = setInterval(fetchItems, pollInterval);
    };
    
    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      clearInterval(interval);
      if (isTabVisible) fetchItems();
      startPolling();
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    startPolling();
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // 🔥 AGGRESSIVE FIX: Add item to MongoDB API with default ELOPIA logo
  const addItem = async (item: MenuItem) => {
    try {
      // 🔥 CRITICAL: Default to ELOPIA logo if no image provided
      const itemToAdd = {
        ...item,
        image: item.image || elopiaLogoPng
      };
      
      console.log('🔥 [MenuContext] Adding item to API:', itemToAdd);
      const response = await axios.post(API_ENDPOINTS.menuItems, itemToAdd);
      
      if (response.data.success) {
        console.log('✅ [MenuContext] Item added to MongoDB with ELOPIA logo');
        // Refresh from API to get the server's version
        await fetchItems();
      } else {
        console.error('❌ [MenuContext] Failed to add item');
        alert('Failed to add item. Please try again.');
      }
    } catch (error) {
      console.error('❌ [MenuContext] Error adding item:', error);
      alert('Failed to add item. Please check your connection.');
    }
  };

  // 🔥 AGGRESSIVE FIX: Delete item from MongoDB API
  const deleteItem = async (id: string) => {
    try {
      console.log('🔥 [MenuContext] Deleting item from API:', id);
      const response = await axios.delete(`${API_ENDPOINTS.menuItems}/${id}`);
      
      if (response.data.success) {
        console.log('✅ [MenuContext] Item deleted from MongoDB');
        // Refresh from API
        await fetchItems();
      } else {
        console.error('❌ [MenuContext] Failed to delete item');
        alert('Failed to delete item. Please try again.');
      }
    } catch (error) {
      console.error('❌ [MenuContext] Error deleting item:', error);
      alert('Failed to delete item. Please check your connection.');
    }
  };

  // 🔥 AGGRESSIVE FIX: Update item in MongoDB API
  const updateItem = async (id: string, updates: Partial<MenuItem>) => {
    try {
      console.log('🔥🔥🔥 [MenuContext] Updating item in API:', id);
      console.log('🔥🔥🔥 [MenuContext] Updates object:', updates);
      console.log('🔥🔥🔥 [MenuContext] Options field:', updates.options);
      
      const response = await axios.put(`${API_ENDPOINTS.menuItems}/${id}`, updates);
      
      console.log('🔥🔥🔥 [MenuContext] Update response:', response.data);
      
      if (response.data.success) {
        console.log('✅ [MenuContext] Item updated in MongoDB');
        // Refresh from API
        await fetchItems();
      } else {
        console.error('❌ [MenuContext] Failed to update item');
        alert('Failed to update item. Please try again.');
      }
    } catch (error) {
      console.error('❌ [MenuContext] Error updating item:', error);
      alert('Failed to update item. Please check your connection.');
    }
  };

  const getItemsByCategory = (categoryId: string) => {
    return items.filter((item) => item.categoryId === categoryId);
  };

  const value: MenuContextType = {
    items,
    loading,
    addItem,
    deleteItem,
    updateItem,
    getItemsByCategory,
    refreshItems: fetchItems,
  };

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
};

export const useMenuContext = () => {
  const context = useContext(MenuContext);
  if (context === undefined) {
    throw new Error('useMenuContext must be used within a MenuProvider');
  }
  return context;
};
