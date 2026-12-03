import React, { useState, useEffect } from 'react';
import { useMenuContext, MenuItem } from '../contexts/MenuContext';
import { useOrderContext } from '../contexts/OrderContext';
import { useTableStore } from '../store/tableStore';
import { useAuthStore } from '../store/authStore';
import { useNavigate, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { ElopiaLogo } from '../components/ElopiaLogo';

interface MenuItemWithDetails extends MenuItem {
  ingredients?: string[];
  allergens?: string[];
  calories?: number;
}

interface LocationState {
  tableId?: string;
  tableNumber?: string;
  callId?: string;
}

const MenuPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as LocationState;
  const menuContextItems = useMenuContext().items;
  const { addOrder, updateOrder, orders, fetchFreshOrders } = useOrderContext();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItemWithDetails[]>([]);
  const [filteredItems, setFilteredItems] = useState<MenuItemWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartItems, setCartItems] = useState<MenuItemWithDetails[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItemWithDetails | null>(null);
  
  // 🔥 ULTRA-AGGRESSIVE DUPLICATE PREVENTION: Processing flag + debounce
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastCheckoutTime, setLastCheckoutTime] = useState(0);
  
  // 🔥 NEW: Option selection modal state
  const [optionModal, setOptionModal] = useState<{
    isOpen: boolean;
    item: MenuItemWithDetails | null;
    selectedOption: string;
  }>({
    isOpen: false,
    item: null,
    selectedOption: '',
  });
  
  // Store table info from navigation state
  const [tableInfo, setTableInfo] = useState<{ tableId: string; tableNumber: string }>({
    tableId: locationState?.tableId || '',
    tableNumber: locationState?.tableNumber || ''
  });

  useEffect(() => {
    console.log('[MenuPage] 📍 Navigation state:', locationState);
    console.log('[MenuPage] 📍 Table info from state:', tableInfo);
  }, [locationState, tableInfo]);

  // Custom categories - 8 categories with professional SVG icons
  const customCategories = [
    { 
      id: 'hot-drink', 
      name: 'Hot Drink', 
      icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 2a1 1 0 00-.707 1.707L7 4.414v3.758a1 1 0 01-.293.707l-4 4C.817 14.769 2.156 18 4.828 18h10.343c2.673 0 4.012-3.231 2.122-5.121l-4-4A1 1 0 0113 8.172V4.414l.707-.707A1 1 0 0013 2H7zm2 6.172V4h2v4.172a3 3 0 00.879 2.121l1.027 1.027a4 4 0 00-2.171.102l-.47.156a4 4 0 01-2.53 0l-.563-.187a1.993 1.993 0 00-.114-.035l1.063-1.063A3 3 0 009 8.172z" clipRule="evenodd"/></svg>
    },
    { 
      id: 'ice-drink', 
      name: 'Ice Drink', 
      icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z"/></svg>
    },
    { 
      id: 'juice', 
      name: 'Juice', 
      icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"/></svg>
    },
    { 
      id: 'food', 
      name: 'Food', 
      icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/></svg>
    },
    { 
      id: 'soft-drink', 
      name: 'Soft Drink', 
      icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2H6zm1 2a1 1 0 000 2h6a1 1 0 100-2H7zm6 7a1 1 0 011 1v3a1 1 0 11-2 0v-3a1 1 0 011-1zm-3 3a1 1 0 100 2 1 1 0 000-2zm-4 1a1 1 0 112 0 1 1 0 01-2 0zm1-5a1 1 0 100 2 1 1 0 000-2zm3 1a1 1 0 112 0 1 1 0 01-2 0z" clipRule="evenodd"/></svg>
    },
    { 
      id: 'extra', 
      name: 'Extra', 
      icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 3.5a1.5 1.5 0 013 0V4a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-.5a1.5 1.5 0 000 3h.5a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-.5a1.5 1.5 0 00-3 0v.5a1 1 0 01-1 1H6a1 1 0 01-1-1v-3a1 1 0 00-1-1h-.5a1.5 1.5 0 010-3H4a1 1 0 001-1V6a1 1 0 011-1h3a1 1 0 001-1v-.5z"/></svg>
    },
    { 
      id: 'coffee-powder', 
      name: 'Coffee Powder', 
      icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm3.293 1.293a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414-1.414L7.586 10 5.293 7.707a1 1 0 010-1.414zM11 12a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/></svg>
    },
    { 
      id: 'traditional', 
      name: 'Traditional', 
      icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z"/></svg>
    },
  ];

  // Helper functions to get ingredients and allergens
  const getIngredientsForItem = (itemName: string): string[] => {
    const ingredientMap: Record<string, string[]> = {
      'Oysters Rockefeller': ['Fresh oysters', 'Herb butter', 'Breadcrumb', 'Spinach', 'Parmesan'],
      'Foie Gras Terrine': ['Foie gras', 'Truffle', 'Brioche', 'Cognac', 'Salt'],
      'Lobster Bisque': ['Lobster', 'Cream', 'Cognac', 'Fish stock', 'Garlic'],
      'Heirloom Greens': ['Mixed greens', 'Balsamic vinegar', 'Parmesan', 'Olive oil'],
      'Burrata & Tomato': ['Buffalo burrata', 'Heirloom tomatoes', 'Basil', 'Basil oil'],
      'Beetroot & Goat Cheese': ['Roasted beetroot', 'Goat cheese', 'Walnuts', 'Red onion'],
      'Wagyu Ribeye': ['Japanese Wagyu beef', 'Seasonal vegetables', 'Olive oil', 'Sea salt'],
      'Duck Breast': ['Duck breast', 'Cherry', 'Potato', 'Gastrique'],
      'Lamb Chops': ['Lamb chops', 'Rosemary', 'Herbs', 'Jus'],
      'Chilean Sea Bass': ['Sea bass fillet', 'Lemon', 'Butter', 'Asparagus'],
      'King Crab Legs': ['Alaskan king crab', 'Butter', 'Lemon'],
      'Scallops Provençale': ['Diver scallops', 'Garlic', 'Tomato', 'Herbs'],
      'Fettuccine Alfredo': ['Fettuccine pasta', 'Parmesan', 'Cream', 'Butter'],
      'Tagliatelle Bolognese': ['Tagliatelle pasta', 'Ground beef', 'Tomato', 'Garlic'],
      'Ravioli al Tartufo': ['Pasta dough', 'Truffle', 'Brown butter', 'Sage'],
      'Chocolate Soufflé': ['Dark chocolate', 'Eggs', 'Sugar', 'Butter'],
      'Crème Brûlée': ['Cream', 'Egg yolks', 'Madagascar vanilla', 'Sugar'],
      'Pistachio Panna Cotta': ['Cream', 'Pistachio', 'Gelatin', 'Berry'],
      'Château Margaux 2015': ['Bordeaux wine', 'Cabernet Sauvignon'],
      'Cristal Champagne': ['Vintage champagne', 'Chardonnay', 'Pinot Noir'],
      'Espresso Martini': ['Premium vodka', 'Espresso', 'Coffee liqueur', 'Sugar'],
    };
    return ingredientMap[itemName] || ['Proprietary blend of premium ingredients'];
  };

  const getAllergensForItem = (itemName: string): string[] => {
    const allergenMap: Record<string, string[]> = {
      'Oysters Rockefeller': ['Shellfish', 'Gluten'],
      'Foie Gras Terrine': ['Liver', 'Gluten'],
      'Lobster Bisque': ['Shellfish', 'Dairy', 'Gluten'],
      'Heirloom Greens': ['Dairy'],
      'Burrata & Tomato': ['Dairy'],
      'Beetroot & Goat Cheese': ['Dairy'],
      'Wagyu Ribeye': [],
      'Duck Breast': [],
      'Lamb Chops': [],
      'Chilean Sea Bass': ['Fish'],
      'King Crab Legs': ['Shellfish'],
      'Scallops Provençale': ['Shellfish'],
      'Fettuccine Alfredo': ['Gluten', 'Dairy'],
      'Tagliatelle Bolognese': ['Gluten'],
      'Ravioli al Tartufo': ['Gluten', 'Dairy'],
      'Chocolate Soufflé': ['Gluten', 'Dairy', 'Eggs'],
      'Crème Brûlée': ['Dairy', 'Eggs'],
      'Pistachio Panna Cotta': ['Dairy', 'Tree nuts'],
      'Château Margaux 2015': ['Sulfites'],
      'Cristal Champagne': ['Sulfites'],
      'Espresso Martini': ['Dairy'],
    };
    return allergenMap[itemName] || [];
  };

  const getCaloriesForItem = (itemName: string): number => {
    const calorieMap: Record<string, number> = {
      'Oysters Rockefeller': 180,
      'Foie Gras Terrine': 320,
      'Lobster Bisque': 250,
      'Heirloom Greens': 120,
      'Burrata & Tomato': 210,
      'Beetroot & Goat Cheese': 190,
      'Wagyu Ribeye': 650,
      'Duck Breast': 480,
      'Lamb Chops': 520,
      'Chilean Sea Bass': 380,
      'King Crab Legs': 340,
      'Scallops Provençale': 280,
      'Fettuccine Alfredo': 520,
      'Tagliatelle Bolognese': 450,
      'Ravioli al Tartufo': 480,
      'Chocolate Soufflé': 380,
      'Crème Brûlée': 320,
      'Pistachio Panna Cotta': 290,
      'Château Margaux 2015': 0,
      'Cristal Champagne': 0,
      'Espresso Martini': 140,
    };
    return calorieMap[itemName] || 200;
  };

  useEffect(() => {
    const loadMenuItems = async () => {
      try {
        setLoading(true);
        console.log('[MenuPage] Loading items from context:', menuContextItems);
        
        // 🔥 DEBUG: Log first item to see if options exist
        if (menuContextItems.length > 0) {
          console.log('[MenuPage] 🔍 First item sample:', menuContextItems[0]);
          console.log('[MenuPage] 🔍 Options field:', menuContextItems[0].options);
        }
        
        const itemsWithDetails = menuContextItems.map((item: MenuItem) => ({
          ...item,
          ingredients: getIngredientsForItem(item.name),
          allergens: getAllergensForItem(item.name),
          calories: getCaloriesForItem(item.name),
        }));
        
        console.log('[MenuPage] 🔍 Items with details sample:', itemsWithDetails[0]);
        
        setMenuItems(itemsWithDetails);
        setFilteredItems(itemsWithDetails);
      } catch (error) {
        console.error('Error loading menu items:', error);
        setMenuItems([]);
        setFilteredItems([]);
      } finally {
        setLoading(false);
      }
    };

    loadMenuItems();
  }, [menuContextItems]);

  useEffect(() => {
    let filtered = menuItems;

    if (selectedCategory) {
      filtered = filtered.filter((item) => item.categoryId === selectedCategory);
    }

    if (searchQuery) {
      filtered = filtered.filter(
        (item) =>
          item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredItems(filtered);
  }, [selectedCategory, searchQuery, menuItems]);

  const handleAddToCart = (item: MenuItemWithDetails) => {
    // 🔥 NEW: Check if item has options - show modal for selection
    if (item.options && item.options.trim()) {
      console.log('[MenuPage] 🔥 Item has options, showing selection modal:', item.options);
      const optionsArray = item.options.split(',').map(opt => opt.trim()).filter(opt => opt);
      setOptionModal({
        isOpen: true,
        item: item,
        selectedOption: optionsArray[0] || '', // Default to first option
      });
    } else {
      // No options - add directly to cart
      console.log('[MenuPage] ✅ No options, adding directly to cart');
      setCartItems([...cartItems, item]);
    }
  };

  const handleRemoveFromCart = (index: number) => {
    setCartItems(cartItems.filter((_, i) => i !== index));
  };

  const handleCheckout = async () => {
    console.log('[MenuPage] 🔴 CHECKOUT STARTED');
    
    // 🔥 ULTRA-AGGRESSIVE DUPLICATE PREVENTION #1: Check if already processing
    if (isProcessing) {
      console.log('[MenuPage] 🛑 BLOCKED: Already processing order, ignoring duplicate click');
      return;
    }
    
    // 🔥 ULTRA-AGGRESSIVE DUPLICATE PREVENTION #2: Debounce (300ms minimum between clicks)
    const now = Date.now();
    if (now - lastCheckoutTime < 300) {
      console.log('[MenuPage] 🛑 BLOCKED: Debounce protection triggered, too fast click');
      return;
    }
    
    if (cartItems.length === 0) {
      alert('Cart is empty');
      return;
    }
    
    // 🔥 SET PROCESSING FLAG IMMEDIATELY - Block all subsequent clicks
    setIsProcessing(true);
    setLastCheckoutTime(now);
    console.log('[MenuPage] 🔒 PROCESSING FLAG SET: Duplicate prevention activated');

    console.log('[MenuPage] 🟡 Getting table info from navigation state...');
    console.log('[MenuPage] 🟢 Table ID from state:', tableInfo.tableId);
    console.log('[MenuPage] 🟢 Table Number from state:', tableInfo.tableNumber);
    
    // PRIORITY 1: Use table info from navigation state (passed when waiter accepted call)
    let currentTableId = tableInfo.tableId;
    let currentTableNumber = tableInfo.tableNumber;
    
    // PRIORITY 2: If no table info from state, try to get from store (fallback)
    if (!currentTableId || !currentTableNumber) {
      console.log('[MenuPage] 🟡 No table info from state, checking store...');
      const waiterCalls = useTableStore.getState().waiterCalls;
      const tables = useTableStore.getState().tables;
      const acceptedCalls = waiterCalls.filter((c) => c.status === 'accepted');
      
      console.log('[MenuPage] 🟢 ALL WAITER CALLS:', waiterCalls);
      console.log('[MenuPage] 🟢 ACCEPTED CALLS:', acceptedCalls);
      console.log('[MenuPage] 🟢 Found', acceptedCalls.length, 'accepted calls to complete');
      
      if (acceptedCalls.length > 0) {
        currentTableId = acceptedCalls[0].tableId;
        currentTableNumber = acceptedCalls[0].tableNumber;
        console.log('[MenuPage] 📍 Got table from accepted calls');
      }
    }
    
    // PRIORITY 3: Check URL parameters for table info (from QR code scan)
    if (!currentTableNumber) {
      const urlParams = new URLSearchParams(window.location.search);
      const tableParam = urlParams.get('table');
      if (tableParam) {
        currentTableNumber = tableParam;
        console.log('[MenuPage] 📍 Got table from URL param:', tableParam);
      }
    }
    
    console.log('[MenuPage] 📍 FINAL Order table ID:', currentTableId, 'Number:', currentTableNumber);
    
    // Get waiter ID, name, and user info from auth store
    let waiterId = '';
    let waiterName = 'Unknown Waiter';
    let user = null; // Declare user outside try block so it's accessible later
    
    try {
      const authState = useAuthStore.getState();
      user = authState.user; // Assign to outer scope variable
      if (user) {
        // CRITICAL: Use _id for assignments, fall back to id, NEVER use username/name string
        waiterId = user._id || user.id || '';
        waiterName = user.firstName || user.username || 'Unknown Waiter';
        console.log('[MenuPage] 👤 Waiter _id:', user._id, 'id:', user.id, 'Using:', waiterId);
      }
    } catch (e) {
      console.error('[MenuPage] Error getting auth:', e);
    }

    // ⭐ AGGRESSIVE CATEGORY-BASED KITCHEN ROUTING
    // Kitchen 1: ONLY handles hot-drink, ice-drink, juice, soft-drink, extra, coffee-powder
    // Kitchen 2: ONLY handles food, traditional
    const determineKitchen = (): string => {
      // Define explicit kitchen assignments
      const kitchen1Categories = ['hot-drink', 'ice-drink', 'juice', 'soft-drink', 'extra', 'coffee-powder'];
      const kitchen2Categories = ['food', 'traditional'];
      
      console.log('[MenuPage] 🍳🍳🍳 === KITCHEN ROUTING DEBUG START ===');
      console.log('[MenuPage] 🍳 Total cart items:', cartItems.length);
      console.log('[MenuPage] 🍳 Cart items full data:', cartItems);
      
      // Check each item in cart and split by kitchen
      const kitchen1Items: any[] = [];
      const kitchen2Items: any[] = [];
      
      cartItems.forEach((item: any, index: number) => {
        const categoryId = item.categoryId || item.category || '';
        console.log(`[MenuPage] 🍳 Item ${index + 1}: "${item.name}"`);
        console.log(`[MenuPage] 🍳   - categoryId: "${categoryId}"`);
        
        if (kitchen1Categories.includes(categoryId)) {
          kitchen1Items.push(item);
          console.log(`[MenuPage] 🍳   - Assigned to Kitchen 1`);
        } else if (kitchen2Categories.includes(categoryId)) {
          kitchen2Items.push(item);
          console.log(`[MenuPage] 🍳   - Assigned to Kitchen 2`);
        } else {
          // Default to Kitchen 1 if no match
          kitchen1Items.push(item);
          console.log(`[MenuPage] 🍳   - No match, defaulting to Kitchen 1`);
        }
      });
      
      console.log('[MenuPage] 🍳 Kitchen 1 items:', kitchen1Items.length);
      console.log('[MenuPage] 🍳 Kitchen 2 items:', kitchen2Items.length);
      
      return { kitchen1Items, kitchen2Items };
    };

    // 🔥 SPLIT ORDER BY KITCHEN: Create separate orders for each kitchen
    // But use SAME timestamp so Cashier groups them into one payment
    console.log('[MenuPage] 🆕 Splitting order by kitchen assignment');
    
    const { kitchen1Items, kitchen2Items } = determineKitchen();
    const orderTimestamp = Date.now(); // Same timestamp for both orders
    const orderNumberBase = String(orderTimestamp).slice(-4);
    
    const orders = [];
    
    // Create Kitchen 1 order if there are items
    if (kitchen1Items.length > 0) {
      const kitchen1Order = {
        id: `order-${orderTimestamp}-k1`,
        orderNumber: `#${orderNumberBase}K1`,
        tableId: currentTableId,              
        tableNumber: currentTableNumber,
        items: kitchen1Items.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          categoryId: (item as any).categoryId || (item as any).category || '',
        })),
        totalAmount: kitchen1Items.reduce((sum, item) => sum + item.price, 0),
        status: 'pending' as const,
        priority: 'medium' as const,
        createdAt: new Date(orderTimestamp),
        createdBy: waiterId || 'system',
        assignedKitchen: 'kitchen1',
      };
      
      console.log('[MenuPage] 🔥 Kitchen 1 ORDER:', kitchen1Order.orderNumber);
      console.log('[MenuPage] 🟠 - Items:', kitchen1Order.items.length);
      console.log('[MenuPage] 🟠 - Amount:', kitchen1Order.totalAmount);
      orders.push(kitchen1Order);
    }
    
    // Create Kitchen 2 order if there are items
    if (kitchen2Items.length > 0) {
      const kitchen2Order = {
        id: `order-${orderTimestamp}-k2`,
        orderNumber: `#${orderNumberBase}K2`,
        tableId: currentTableId,              
        tableNumber: currentTableNumber,
        items: kitchen2Items.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          categoryId: (item as any).categoryId || (item as any).category || '',
        })),
        totalAmount: kitchen2Items.reduce((sum, item) => sum + item.price, 0),
        status: 'pending' as const,
        priority: 'medium' as const,
        createdAt: new Date(orderTimestamp),
        createdBy: waiterId || 'system',
        assignedKitchen: 'kitchen2',
      };
      
      console.log('[MenuPage] 🔥 Kitchen 2 ORDER:', kitchen2Order.orderNumber);
      console.log('[MenuPage] 🟠 - Items:', kitchen2Order.items.length);
      console.log('[MenuPage] 🟠 - Amount:', kitchen2Order.totalAmount);
      orders.push(kitchen2Order);
    }
    
    // Add all orders (will be grouped in Cashier by timestamp)
    for (const order of orders) {
      await addOrder(order);
    }

    // Clear cart and localStorage
    setCartItems([]);
    // REMOVED: Use API for data management // Clean up after order
    
    // 🔥 RESET PROCESSING FLAG - Re-enable checkout button
    setIsProcessing(false);
    console.log('[MenuPage] 🔓 PROCESSING FLAG CLEARED: Ready for next order');
    
    // AGGRESSIVE: Use React Router navigate (keeps auth session)
    console.log('[MenuPage] 🟠 Showing success and navigating');
    // 🔥 REMOVED ALERT - Silent order creation
    navigate('/waiter'); // Navigate without hard refresh
  };

  const cartTotal = cartItems.reduce((sum, item) => sum + item.price, 0);
  const cartCount = cartItems.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 pb-20">
      <div className="w-full px-4 lg:px-8">{/* HEADER - Professional with Centered Title */}
        <div className="mb-4 lg:mb-6">
          <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100 lg:p-5 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-3">
              {/* ELOPIA Logo - Left */}
              <div className="flex-shrink-0">
                <ElopiaLogo size="md" showGlow />
              </div>
              {/* Title - Center */}
              <div className="flex-1 text-center">
                <h1 className="text-xl font-black bg-gradient-to-r from-orange-700 to-orange-600 bg-clip-text text-transparent lg:text-3xl">
                  Menu Management
                </h1>
                <p className="text-xs text-gray-600 font-medium lg:text-sm">ELOPIA Coffee - Discover & Order</p>
              </div>
              {/* Cart Icon - Right */}
              {cartCount > 0 ? (
                <div className="relative flex-shrink-0">
                  <button 
                    onClick={() => setShowCart(!showCart)}
                    className="p-2.5 bg-gradient-to-br from-red-500 to-red-600 rounded-xl lg:p-3 shadow-lg hover:shadow-xl transition-all"
                  >
                    <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                    </svg>
                  </button>
                  <div className="absolute -top-1 -right-1 bg-orange-400 text-gray-900 rounded-full w-5 h-5 flex items-center justify-center text-xs font-black border-2 border-white shadow-md">
                    {cartCount}
                  </div>
                </div>
              ) : (
                <div className="p-2.5 bg-gradient-to-br from-orange-600 to-orange-600 rounded-xl lg:p-3 shadow-lg flex-shrink-0">
                  <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.001a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.001a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Search Bar - Professional */}
        <div className="mb-4 lg:mb-5">
          <div className="relative max-w-2xl mx-auto">
            <svg className="w-5 h-5 text-orange-600 absolute left-4 top-3 lg:top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search for delicious dishes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 rounded-xl text-sm focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all shadow-sm lg:text-base lg:py-3.5"
            />
          </div>
        </div>

        {/* Category Pills - Professional */}
        <div className="mb-4 lg:mb-5">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide lg:gap-3">
            <button
              onClick={() => setSelectedCategory(null)}
              className={clsx(
                'px-5 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all shadow-md hover:shadow-lg transform hover:scale-105 border-2 lg:text-base lg:px-6 lg:py-3',
                selectedCategory === null
                  ? 'bg-gradient-to-r from-orange-600 to-orange-700 text-white border-orange-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-orange-400'
              )}
            >
              🍽️ All
            </button>
            {customCategories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={clsx(
                  'px-5 py-2.5 rounded-full text-sm font-bold whitespace-nowrap flex items-center gap-2 transition-all shadow-md hover:shadow-lg transform hover:scale-105 border-2 lg:text-base lg:px-6 lg:py-3',
                  selectedCategory === category.id
                    ? 'bg-gradient-to-r from-orange-600 to-orange-600 text-white border-orange-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:border-orange-400'
                )}
              >
                {category.icon}
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Stats Bar - Professional Premium Cards */}
        <div className="mt-4 grid grid-cols-3 gap-3 px-3">
          {/* Menu Items Card */}
          <div className="relative bg-white rounded-2xl p-4 shadow-lg border-2 border-orange-100 transform hover:scale-105 transition-all overflow-hidden">
            {/* Gradient Overlay */}
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-orange-400 to-orange-600 rounded-bl-full opacity-10"></div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <div className="bg-orange-100 rounded-xl p-2.5 shadow-sm">
                  <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.001a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.001a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-black text-orange-600">{filteredItems.length}</p>
                </div>
              </div>
              <p className="text-xs font-bold text-gray-600 uppercase tracking-wide">Menu Items</p>
              <div className="mt-2 h-1 bg-gradient-to-r from-orange-400 to-orange-600 rounded-full"></div>
            </div>
          </div>
          
          {/* Cart Card */}
          <div className="relative bg-white rounded-2xl p-4 shadow-lg border-2 border-orange-100 transform hover:scale-105 transition-all overflow-hidden">
            {/* Gradient Overlay */}
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-orange-400 to-orange-600 rounded-bl-full opacity-10"></div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <div className="bg-orange-100 rounded-xl p-2.5 shadow-sm">
                  <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                  </svg>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-black text-orange-600">{cartCount}</p>
                </div>
              </div>
              <p className="text-xs font-bold text-gray-600 uppercase tracking-wide">In Cart</p>
              <div className="mt-2 h-1 bg-gradient-to-r from-orange-400 to-orange-600 rounded-full"></div>
            </div>
          </div>
          
          {/* Total Card */}
          <div className="relative bg-white rounded-2xl p-4 shadow-lg border-2 border-orange-100 transform hover:scale-105 transition-all overflow-hidden">
            {/* Gradient Overlay */}
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-orange-400 to-orange-600 rounded-bl-full opacity-10"></div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <div className="bg-orange-100 rounded-xl p-2.5 shadow-sm">
                  <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black text-orange-600">{cartTotal.toFixed(0)}</p>
                  <p className="text-xs font-bold text-orange-500">ብር</p>
                </div>
              </div>
              <p className="text-xs font-bold text-gray-600 uppercase tracking-wide">Total Value</p>
              <div className="mt-2 h-1 bg-gradient-to-r from-orange-400 to-orange-600 rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Menu Items - Compact Card Design */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin mx-auto mb-3"></div>
              <p className="text-gray-600 font-semibold text-sm">Loading menu...</p>
            </div>
          </div>
        ) : filteredItems.length > 0 ? (
          <div className="mt-4 space-y-2 px-3 mb-6">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl shadow-md hover:shadow-lg border border-gray-200 overflow-hidden transition-all duration-300 hover:border-orange-400"
              >
                <div className="flex items-center gap-3 p-3">
                  {/* Item Image - FULLY MAXIMIZED ELOPIA Logo with Luxury Shadow - No Orange Frame */}
                  <div className="flex-shrink-0 w-40 h-32">
                    <div className="w-full h-full bg-white rounded-2xl shadow-2xl flex items-center justify-center p-3 border border-gray-100">
                      <ElopiaLogo size="xl" />
                    </div>
                  </div>

                  {/* Item Details - Compact */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-gray-900 mb-0.5">{item.name}</h3>
                    <p className="text-xs text-gray-600 leading-tight line-clamp-1">{item.description}</p>

                    {/* 🔥 NEW: Show options badge if item has options */}
                    {item.options && item.options.trim() && (
                      <div className="mt-1 flex items-center gap-1">
                        <svg className="w-3.5 h-3.5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                        <span className="text-xs text-orange-700 font-bold">
                          {item.options.split(',').length} Options Available
                        </span>
                      </div>
                    )}

                    {/* Badges - Smaller */}
                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                      {item.rating && (
                        <span className="inline-flex items-center gap-0.5 bg-gradient-to-r from-orange-100 to-orange-200 border border-orange-300 px-2 py-0.5 rounded-full shadow-sm">
                          <span className="text-sm">⭐</span>
                          <span className="text-xs font-bold text-orange-800">{item.rating}</span>
                        </span>
                      )}
                      {item.isVegetarian && (
                        <span className="inline-flex items-center gap-0.5 bg-gradient-to-r from-orange-100 to-orange-200 border border-orange-300 px-2 py-0.5 rounded-full text-xs font-bold text-orange-800 shadow-sm">
                          🌱
                        </span>
                      )}
                      {item.isSpicy && (
                        <span className="inline-flex items-center gap-0.5 bg-gradient-to-r from-red-100 to-red-200 border border-red-300 px-2 py-0.5 rounded-full text-xs font-bold text-red-800 shadow-sm">
                          🌶️
                        </span>
                      )}
                      <span className="inline-flex items-center bg-gradient-to-r from-gray-100 to-gray-200 border border-gray-300 px-2 py-0.5 rounded-full text-xs font-bold text-gray-700 shadow-sm">
                        {item.calories} cal
                      </span>
                    </div>
                  </div>

                  {/* Price & Order Button - Side by Side at End */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    {/* Price Display */}
                    <div className="text-right">
                      <p className="text-2xl font-black text-orange-700">{item.price.toFixed(0)}</p>
                      <p className="text-xs font-bold text-orange-600">ብር</p>
                    </div>
                    
                    {/* Order Button - Large & Professional */}
                    <button
                      onClick={() => handleAddToCart(item)}
                      className="px-6 py-3 bg-gradient-to-r from-orange-600 to-orange-600 hover:from-orange-700 hover:to-orange-700 text-white rounded-xl font-black text-base shadow-lg hover:shadow-xl transition-all transform hover:scale-105 active:scale-95 whitespace-nowrap flex items-center gap-2"
                    >
                      {item.options && item.options.trim() ? (
                        <>
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                          </svg>
                          <span>Select</span>
                        </>
                      ) : (
                        <span>Order</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 bg-white rounded-xl shadow-md border border-gray-200 p-10 text-center mx-3">
            <div className="text-4xl mb-3">🔍</div>
            <p className="text-gray-600 font-semibold text-base">No dishes found</p>
            <p className="text-gray-500 text-sm mt-1">Try adjusting your search or filters</p>
          </div>
        )}

        {/* Shopping Cart - Compact Fixed Bottom Bar */}
        {cartItems.length > 0 && (
          <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 border-t-2 border-orange-500 shadow-2xl z-50">
            <div className="w-full px-4 lg:px-8 py-3">{/* Cart content */}
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <svg className="w-5 h-5 text-orange-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                    </svg>
                    Your Order
                  </h3>
                  <p className="text-orange-400 font-bold text-sm">{cartCount} {cartCount === 1 ? 'Item' : 'Items'}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl px-4 py-2 border border-orange-400 shadow-lg">
                    <p className="text-xs text-white font-semibold opacity-90">Total</p>
                    <p className="text-2xl font-black text-white">{cartTotal.toFixed(0)} <span className="text-sm">ብር</span></p>
                  </div>
                  <button
                    onClick={handleCheckout}
                    disabled={isProcessing}
                    className={`px-5 py-2.5 text-white rounded-xl font-black text-base shadow-lg transition-all border border-orange-400 ${
                      isProcessing 
                        ? 'bg-gray-400 cursor-not-allowed opacity-60' 
                        : 'bg-gradient-to-r from-orange-500 to-orange-500 hover:from-orange-600 hover:to-orange-600 hover:shadow-xl transform hover:scale-105 active:scale-95'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {isProcessing ? (
                        <>
                          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Processing...
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                          </svg>
                          Checkout
                        </>
                      )}
                    </span>
                  </button>
                </div>
              </div>
              
              {/* Cart Items List - Compact */}
              <div className="space-y-1 max-h-24 overflow-y-auto">
                {cartItems.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-white bg-opacity-10 rounded-lg backdrop-blur-sm border border-white border-opacity-20">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div className="text-lg">{item.image}</div>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-bold text-white block truncate">{item.name}</span>
                        <p className="text-xs text-orange-400 font-semibold">{item.price.toFixed(0)} ብር</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveFromCart(idx)}
                      className="bg-red-500 hover:bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center font-bold text-sm shadow-md hover:shadow-lg transition-all transform hover:scale-110 flex-shrink-0"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 🔥 PROFESSIONAL OPTION SELECTION MODAL */}
        {optionModal.isOpen && optionModal.item && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
              {/* Header */}
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                      <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white">Select Option</h2>
                      <p className="text-orange-100 text-sm">{optionModal.item.name}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setOptionModal({ isOpen: false, item: null, selectedOption: '' })}
                    className="text-white/80 hover:text-white hover:bg-white/20 rounded-full p-1.5 transition-all"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-6 space-y-5">
                {/* Price Badge - Clean & Simple */}
                <div className="flex items-center justify-between bg-orange-50 rounded-lg px-4 py-3 border border-orange-200">
                  <span className="text-sm font-semibold text-gray-700">Price</span>
                  <span className="text-2xl font-bold text-orange-600">
                    {optionModal.item.price.toFixed(0)} <span className="text-sm">ብር</span>
                  </span>
                </div>

                {/* Dropdown-Style Options */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
                    Choose Option *
                  </label>
                  
                  {/* Professional Dropdown */}
                  <div className="relative">
                    <select
                      value={optionModal.selectedOption}
                      onChange={(e) => setOptionModal({ ...optionModal, selectedOption: e.target.value })}
                      className="w-full px-4 py-3.5 bg-white border-2 border-gray-300 rounded-lg text-gray-900 font-semibold text-base appearance-none cursor-pointer focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all pr-10"
                    >
                      <option value="" disabled>Select an option...</option>
                      {optionModal.item.options?.split(',').map((option, idx) => {
                        const trimmedOption = option.trim();
                        if (!trimmedOption) return null;
                        return (
                          <option key={idx} value={trimmedOption}>
                            {trimmedOption}
                          </option>
                        );
                      })}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>

                  {/* Selected Option Preview */}
                  {optionModal.selectedOption && (
                    <div className="mt-3 flex items-center gap-2 text-sm bg-green-50 text-green-700 px-3 py-2 rounded-lg border border-green-200">
                      <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span className="font-medium">Selected: {optionModal.selectedOption}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer - Professional Actions */}
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex gap-3">
                <button
                  onClick={() => setOptionModal({ isOpen: false, item: null, selectedOption: '' })}
                  className="px-6 py-3 rounded-lg border-2 border-gray-300 text-gray-700 font-semibold text-sm hover:bg-gray-100 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (!optionModal.selectedOption) {
                      alert('⚠️ Please select an option!');
                      return;
                    }
                    
                    console.log('[MenuPage] ✅ Adding to cart with option:', optionModal.selectedOption);
                    
                    // Add item to cart with selected option stored in name
                    const itemWithOption = {
                      ...optionModal.item,
                      name: `${optionModal.item.name} (${optionModal.selectedOption})`,
                    };
                    
                    setCartItems([...cartItems, itemWithOption]);
                    setOptionModal({ isOpen: false, item: null, selectedOption: '' });
                  }}
                  disabled={!optionModal.selectedOption}
                  className={`flex-1 px-6 py-3 rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
                    optionModal.selectedOption
                      ? 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow-lg hover:shadow-xl'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                  </svg>
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MenuPage;
