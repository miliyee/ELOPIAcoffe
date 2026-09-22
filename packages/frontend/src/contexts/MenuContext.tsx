import React, { createContext, useContext, useState, useEffect } from 'react';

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
}

interface MenuContextType {
  items: MenuItem[];
  addItem: (item: MenuItem) => void;
  deleteItem: (id: string) => void;
  updateItem: (id: string, item: Partial<MenuItem>) => void;
  getItemsByCategory: (categoryId: string) => MenuItem[];
}

const MenuContext = createContext<MenuContextType | undefined>(undefined);

export const MenuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<MenuItem[]>(() => {
    // Initialize state from localStorage immediately (not in useEffect)
    try {
      const saved = localStorage.getItem('restaurant-menu-items');
      if (saved) {
        const parsed = JSON.parse(saved);
        console.log('[MenuContext] Initialized from localStorage:', parsed);
        return parsed;
      }
    } catch (error) {
      console.error('[MenuContext] Error initializing from localStorage:', error);
    }
    console.log('[MenuContext] Initialized with empty array');
    return [];
  });

  // Save items to localStorage whenever they change
  useEffect(() => {
    console.log('[MenuContext] Saving to localStorage:', items);
    localStorage.setItem('restaurant-menu-items', JSON.stringify(items));
  }, [items]);

  const addItem = (item: MenuItem) => {
    console.log('[MenuContext] Adding item:', item);
    setItems((prev) => [...prev, item]);
  };

  const deleteItem = (id: string) => {
    console.log('[MenuContext] Deleting item:', id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateItem = (id: string, updates: Partial<MenuItem>) => {
    console.log('[MenuContext] Updating item:', id, updates);
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const getItemsByCategory = (categoryId: string) => {
    return items.filter((item) => item.categoryId === categoryId);
  };

  const value: MenuContextType = {
    items,
    addItem,
    deleteItem,
    updateItem,
    getItemsByCategory,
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
