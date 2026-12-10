import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { useMenuContext, MenuItem } from '../contexts/MenuContext';
import { useOrderContext } from '../contexts/OrderContext';
import { useTableStore } from '../store/tableStore';
import clsx from 'clsx';
import { ElopiaLogo } from '../components/ElopiaLogo';

interface MenuItemWithDetails extends MenuItem {
  ingredients?: string[];
  allergens?: string[];
  calories?: number;
}

interface CartItem extends MenuItemWithDetails {
  quantity: number;
  selectedOption?: string;
}

interface LocationState {
  tableId?: string;
  tableNumber?: string;
}

const CustomerMenuPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { tableData } = useParams<{ tableData: string }>();
  const locationState = location.state as LocationState;
  
  const menuContextItems = useMenuContext().items;
  const { addOrder } = useOrderContext();
  
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItemWithDetails[]>([]);
  const [filteredItems, setFilteredItems] = useState<MenuItemWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [showOrderSuccess, setShowOrderSuccess] = useState(false);
  
  // Extract table info from URL params
  const [tableInfo, setTableInfo] = useState<{ tableId: string; tableNumber: string }>({
    tableId: '',
    tableNumber: ''
  });

  // Parse table data from URL
  useEffect(() => {
    if (tableData) {
      try {
        const decodedData = atob(tableData);
        const table = JSON.parse(decodedData);
        setTableInfo({
          tableId: table.id,
          tableNumber: table.number
        });
        // Store in localStorage for Call Waiter button
        localStorage.setItem('recent-table', JSON.stringify({ id: table.id, number: table.number }));
        console.log('[CustomerMenu] 📍 Table decoded:', table.number);
      } catch (error) {
        console.error('[CustomerMenu] Error decoding table:', error);
        // Fallback: check URL params
        const params = new URLSearchParams(window.location.search);
        const tableParam = params.get('table');
        const tableIdParam = params.get('tableId');
        if (tableParam && tableIdParam) {
          setTableInfo({ tableId: tableIdParam, tableNumber: tableParam });
        }
      }
    }
  }, [tableData]);

  // Custom categories with professional SVG icons
  const customCategories = [
    { 
      id: 'hot-drink', 
      name: 'Hot Drink', 
      icon: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 2a1 1 0 00-.707 1.707L7 4.414v3.758a1 1 0 01-.293.707l-4 4C.817 14.769 2.156 18 4.828 18h10.343c2.673 0 4.012-3.231 2.122-5.121l-4-4A1 1 0 0113 8.172V4.414l.707-.707A1 1 0 0013 2H7zm2 6.172V4h2v4.172a3 3 0 00.879 2.121l1.027 1.027a4 4 0 00-2.171.102l-.47.156a4 4 0 01-2.53 0l-.563-.187a1.993 1.993 0 00-.114-.035l1.063-1.063A3 3 0 009 8.172z" clipRule="evenodd"/></svg>
    },
    { 
      id: 'ice-drink', 
      name: 'Ice Drink', 
      icon: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z"/></svg>
    },
    { 
      id: 'juice', 
      name: 'Juice', 
      icon: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"/></svg>
    },
    { 
      id: 'food', 
      name: 'Food', 
      icon: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/></svg>
    },
    { 
      id: 'soft-drink', 
      name: 'Soft Drink', 
      icon: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2H6zm1 2a1 1 0 000 2h6a1 1 0 100-2H7zm6 7a1 1 0 011 1v3a1 1 0 11-2 0v-3a1 1 0 011-1zm-3 3a1 1 0 100 2 1 1 0 000-2zm-4 1a1 1 0 112 0 1 1 0 01-2 0zm1-5a1 1 0 100 2 1 1 0 000-2zm3 1a1 1 0 112 0 1 1 0 01-2 0z" clipRule="evenodd"/></svg>
    },
    { 
      id: 'extra', 
      name: 'Extra', 
      icon: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10 3.5a1.5 1.5 0 013 0V4a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-.5a1.5 1.5 0 000 3h.5a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-.5a1.5 1.5 0 00-3 0v.5a1 1 0 01-1 1H6a1 1 0 01-1-1v-3a1 1 0 00-1-1h-.5a1.5 1.5 0 010-3H4a1 1 0 001-1V6a1 1 0 011-1h3a1 1 0 001-1v-.5z"/></svg>
    },
    { 
      id: 'coffee-powder', 
      name: 'Coffee Powder', 
      icon: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm3.293 1.293a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414-1.414L7.586 10 5.293 7.707a1 1 0 010-1.414zM11 12a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/></svg>
    },
    { 
      id: 'traditional', 
      name: 'Traditional', 
      icon: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z"/></svg>
    },
  ];

  useEffect(() => {
    const loadMenuItems = async () => {
      try {
        setLoading(true);
        const itemsWithDetails = menuContextItems.map((item: MenuItem) => ({
          ...item,
        }));
        setMenuItems(itemsWithDetails);
        setFilteredItems(itemsWithDetails);
      } catch (error) {
        console.error('Error loading menu items:', error);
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
    if (item.options && item.options.trim()) {
      const selectedOption = selectedOptions[item.id];
      if (!selectedOption) {
        alert('⚠️ Please select an option first!');
        return;
      }
      
      // Check if item with same option already in cart
      const existingIndex = cartItems.findIndex(
        ci => ci.id === item.id && ci.selectedOption === selectedOption
      );
      
      if (existingIndex >= 0) {
        // Increase quantity
        const updated = [...cartItems];
        updated[existingIndex].quantity += 1;
        setCartItems(updated);
      } else {
        // Add new item
        setCartItems([...cartItems, { ...item, quantity: 1, selectedOption }]);
      }
      
      // Reset selection
      setSelectedOptions(prev => ({ ...prev, [item.id]: '' }));
    } else {
      // No options - check if already in cart
      const existingIndex = cartItems.findIndex(ci => ci.id === item.id);
      if (existingIndex >= 0) {
        const updated = [...cartItems];
        updated[existingIndex].quantity += 1;
        setCartItems(updated);
      } else {
        setCartItems([...cartItems, { ...item, quantity: 1 }]);
      }
    }
  };

  const handleRemoveFromCart = (index: number) => {
    setCartItems(cartItems.filter((_, i) => i !== index));
  };

  const handleUpdateQuantity = (index: number, delta: number) => {
    const updated = [...cartItems];
    updated[index].quantity += delta;
    if (updated[index].quantity <= 0) {
      setCartItems(cartItems.filter((_, i) => i !== index));
    } else {
      setCartItems(updated);
    }
  };

  const handlePlaceOrder = async () => {
    if (isProcessing) return;
    if (cartItems.length === 0) {
      alert('Cart is empty');
      return;
    }
    
    if (!tableInfo.tableId || !tableInfo.tableNumber) {
      alert('⚠️ Table information not found. Please scan QR code again.');
      return;
    }
    
    setIsProcessing(true);
    
    try {
      console.log('[CustomerMenu] 🛒 Placing order for table:', tableInfo.tableNumber);
      
      // Find assigned waiter for this table
      const waiterTableAssignments = (() => {
        try {
          const saved = localStorage.getItem('restaurant-waiter-assignments');
          return saved ? JSON.parse(saved) : {};
        } catch (error) {
          console.error('[CustomerMenu] Error loading assignments:', error);
          return {};
        }
      })();
      
      let assignedWaiterId: string | null = null;
      for (const [waiterId, tableIds] of Object.entries(waiterTableAssignments)) {
        if ((tableIds as string[]).includes(tableInfo.tableId)) {
          assignedWaiterId = waiterId;
          break;
        }
      }
      
      console.log('[CustomerMenu] 🔍 Assigned waiter ID:', assignedWaiterId || 'NONE');
      
      const orderTimestamp = Date.now();
      const orderNumberBase = String(orderTimestamp).slice(-4);
      
      // Split items by kitchen
      const kitchen1Categories = ['hot-drink', 'ice-drink', 'juice', 'soft-drink', 'extra', 'coffee-powder'];
      const kitchen2Categories = ['food', 'traditional'];
      
      const kitchen1Items: any[] = [];
      const kitchen2Items: any[] = [];
      
      cartItems.forEach((cartItem) => {
        const categoryId = cartItem.categoryId || '';
        const orderItem = {
          id: cartItem.id,
          name: cartItem.selectedOption ? `${cartItem.name} (${cartItem.selectedOption})` : cartItem.name,
          price: cartItem.price,
          quantity: cartItem.quantity,
          categoryId: categoryId,
        };
        
        if (kitchen1Categories.includes(categoryId)) {
          kitchen1Items.push(orderItem);
        } else if (kitchen2Categories.includes(categoryId)) {
          kitchen2Items.push(orderItem);
        } else {
          kitchen1Items.push(orderItem);
        }
      });
      
      const totalAmount = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      
      // Create kitchen orders
      const kitchenOrders = [];
      
      if (kitchen1Items.length > 0) {
        const kitchen1Order = {
          id: `order-${orderTimestamp}-k1`,
          orderNumber: `#${orderNumberBase}K1`,
          tableId: tableInfo.tableId,
          tableNumber: tableInfo.tableNumber,
          items: kitchen1Items,
          totalAmount: kitchen1Items.reduce((sum, item) => sum + (item.price * item.quantity), 0),
          status: 'preparing' as const,
          priority: 'medium' as const,
          createdAt: new Date(orderTimestamp),
          createdBy: assignedWaiterId || 'customer',
          createdByName: assignedWaiterId ? 'Customer Order' : 'Walk-in Customer',
          assignedKitchen: 'kitchen1',
          customerOrder: true, // Mark as customer order
          assignedWaiterId: assignedWaiterId, // Link to waiter
        };
        kitchenOrders.push(kitchen1Order);
      }
      
      if (kitchen2Items.length > 0) {
        const kitchen2Order = {
          id: `order-${orderTimestamp}-k2`,
          orderNumber: `#${orderNumberBase}K2`,
          tableId: tableInfo.tableId,
          tableNumber: tableInfo.tableNumber,
          items: kitchen2Items,
          totalAmount: kitchen2Items.reduce((sum, item) => sum + (item.price * item.quantity), 0),
          status: 'preparing' as const,
          priority: 'medium' as const,
          createdAt: new Date(orderTimestamp),
          createdBy: assignedWaiterId || 'customer',
          createdByName: assignedWaiterId ? 'Customer Order' : 'Walk-in Customer',
          assignedKitchen: 'kitchen2',
          customerOrder: true,
          assignedWaiterId: assignedWaiterId,
        };
        kitchenOrders.push(kitchen2Order);
      }
      
      // Send kitchen orders
      for (const order of kitchenOrders) {
        await addOrder(order);
        console.log(`[CustomerMenu] ✅ Sent to ${order.assignedKitchen}:`, order.orderNumber);
      }
      
      // Create waiter notification via waiter-calls API
      if (assignedWaiterId) {
        const waiterNotification = {
          id: `customer-order-${orderTimestamp}`,
          tableId: tableInfo.tableId,
          tableNumber: tableInfo.tableNumber,
          status: 'order-placed',
          timestamp: new Date().toLocaleTimeString(),
          assignedWaiterId: assignedWaiterId,
          orderDetails: {
            items: cartItems.map(item => ({
              name: item.selectedOption ? `${item.name} (${item.selectedOption})` : item.name,
              quantity: item.quantity,
              price: item.price
            })),
            totalAmount: totalAmount,
            orderNumber: `#${orderNumberBase}`
          }
        };
        
        try {
          const response = await fetch('/api/waiter-calls', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(waiterNotification),
          });
          
          if (response.ok) {
            console.log('[CustomerMenu] ✅ Waiter notified');
          }
        } catch (error) {
          console.error('[CustomerMenu] ❌ Failed to notify waiter:', error);
        }
      }
      
      // Clear cart
      setCartItems([]);
      setShowCart(false);
      setShowOrderSuccess(true);
      
      // Hide success message after 3 seconds
      setTimeout(() => {
        setShowOrderSuccess(false);
      }, 3000);
      
      console.log('[CustomerMenu] ✅ Order placed successfully!');
      
    } catch (error) {
      console.error('[CustomerMenu] ❌ Order failed:', error);
      alert(`❌ Order Failed!\n\n${(error as any).message || 'Unknown error'}\n\nPlease try again.`);
    } finally {
      setIsProcessing(false);
    }
  };

  const cartTotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // 🔥 CALL WAITER HANDLER
  const handleCallWaiter = async () => {
    if (!tableInfo.tableId || !tableInfo.tableNumber) {
      alert('⚠️ Table information not found. Please scan QR code again.');
      return;
    }
    
    try {
      const waiterTableAssignments = (() => {
        try {
          const saved = localStorage.getItem('restaurant-waiter-assignments');
          return saved ? JSON.parse(saved) : {};
        } catch (error) {
          return {};
        }
      })();
      
      let assignedWaiterId: string | null = null;
      for (const [waiterId, tableIds] of Object.entries(waiterTableAssignments)) {
        if ((tableIds as string[]).includes(tableInfo.tableId)) {
          assignedWaiterId = waiterId;
          break;
        }
      }
      
      const newCall = {
        id: `call-${Date.now()}`,
        tableId: tableInfo.tableId,
        tableNumber: tableInfo.tableNumber,
        status: 'pending',
        timestamp: new Date().toLocaleTimeString(),
        ...(assignedWaiterId && { assignedWaiterId }),
      };
      
      const store = useTableStore.getState();
      const existingTable = store.tables.find(t => t.id === tableInfo.tableId);
      if (!existingTable) {
        store.addTable({
          id: tableInfo.tableId,
          number: tableInfo.tableNumber,
          status: 'call-pending',
          callTime: newCall.timestamp,
        });
      }
      
      const response = await fetch('/api/waiter-calls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCall),
      });
      
      if (response.ok) {
        alert('✅ Waiter called! Someone will be with you shortly.');
      } else {
        alert('Failed to call waiter. Please try again.');
      }
    } catch (error) {
      console.error('[CustomerMenu] ❌ Call waiter failed:', error);
      alert('Error calling waiter. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 pb-32">
      <div className="w-full">
        {/* 🔥 ULTRA PROFESSIONAL HEADER - FIRST IMPRESSION */}
        <div className="relative bg-gradient-to-br from-orange-600 via-orange-500 to-orange-600 overflow-hidden">
          {/* Animated Background Pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 50%, white 1px, transparent 1px)`,
              backgroundSize: '50px 50px',
              animation: 'drift 20s linear infinite'
            }}></div>
          </div>
          
          {/* Gradient Overlay for Depth */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-orange-700 opacity-30"></div>
          
          {/* Main Header Content */}
          <div className="relative z-10 px-6 pt-8 pb-6">
            {/* Top Bar - Table Info & Cart */}
            <div className="flex items-center justify-between mb-6">
              {/* Table Badge */}
              <div className="flex items-center gap-3">
                <div className="bg-white/20 backdrop-blur-md rounded-2xl px-5 py-2 border-2 border-white/30 shadow-xl">
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                    </svg>
                    <div>
                      <p className="text-[10px] text-white/80 font-bold uppercase tracking-wider leading-none">Table</p>
                      <p className="text-lg font-black text-white leading-none mt-0.5">{tableInfo.tableNumber || '...'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cart Button */}
              {cartCount > 0 ? (
                <button 
                  onClick={() => setShowCart(!showCart)}
                  className="relative group"
                >
                  <div className="bg-white rounded-2xl p-3 shadow-2xl transform group-hover:scale-110 transition-all duration-300 border-2 border-white/50">
                    <svg className="w-7 h-7 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                    </svg>
                    <div className="absolute -top-2 -right-2 bg-gradient-to-br from-green-400 to-green-500 text-white rounded-full w-7 h-7 flex items-center justify-center text-xs font-black border-3 border-white shadow-lg animate-bounce">
                      {cartCount}
                    </div>
                  </div>
                </button>
              ) : (
                <div className="bg-white/20 backdrop-blur-md rounded-2xl p-3 border-2 border-white/30">
                  <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                  </svg>
                </div>
              )}
            </div>

            {/* ELOPIA Logo & Branding */}
            <div className="text-center mb-6">
              {/* Logo Container with Glow */}
              <div className="inline-block mb-4 relative">
                <div className="absolute inset-0 bg-white rounded-3xl blur-2xl opacity-30 animate-pulse"></div>
                <div className="relative bg-white/95 backdrop-blur-sm rounded-3xl p-4 shadow-2xl border-2 border-white/50">
                  <div className="w-32 h-32 flex items-center justify-center">
                    <ElopiaLogo size="xl" showGlow />
                  </div>
                </div>
              </div>

              {/* Brand Name with Gradient */}
              <h1 className="text-4xl font-black text-white mb-2 tracking-tight drop-shadow-2xl" style={{
                textShadow: '0 2px 10px rgba(0,0,0,0.3), 0 0 30px rgba(255,255,255,0.3)'
              }}>
                ELOPIA Coffee
              </h1>
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md rounded-full px-6 py-2 border border-white/30">
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                </svg>
                <p className="text-sm font-bold text-white">Premium Ethiopian Coffee Experience</p>
              </div>
            </div>

            {/* Welcome Message */}
            <div className="text-center mb-4">
              <div className="inline-block bg-gradient-to-r from-white/10 via-white/20 to-white/10 backdrop-blur-md rounded-2xl px-8 py-4 border border-white/30 shadow-xl">
                <p className="text-white/90 text-sm font-semibold mb-1">Welcome to our menu</p>
                <p className="text-2xl font-black text-white drop-shadow-lg">Select & Order</p>
              </div>
            </div>
          </div>

          {/* Bottom Wave Design */}
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
              <path d="M0 48H1440V24C1440 24 1320 0 1080 0C840 0 720 48 480 48C240 48 120 24 0 24V48Z" fill="white" fillOpacity="0.1"/>
              <path d="M0 48H1440V32C1440 32 1320 16 1080 16C840 16 720 48 480 48C240 48 120 32 0 32V48Z" fill="white" fillOpacity="0.2"/>
              <path d="M0 48H1440V40C1440 40 1320 32 1080 32C840 32 720 48 480 48C240 48 120 40 0 40V48Z" fill="rgb(249, 250, 251)"/>
            </svg>
          </div>
        </div>

        <div className="px-4 lg:px-8">

        {/* Search Bar */}
        <div className="mb-4">
          <div className="relative max-w-2xl mx-auto">
            <svg className="w-5 h-5 text-orange-600 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search menu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 rounded-xl text-sm focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all shadow-sm"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="mb-4">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button
              onClick={() => setSelectedCategory(null)}
              className={clsx(
                'px-5 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all shadow-md hover:shadow-lg border-2 flex items-center gap-2',
                selectedCategory === null
                  ? 'bg-gradient-to-r from-orange-600 to-orange-700 text-white border-orange-600'
                  : 'bg-white text-gray-700 border-gray-300'
              )}
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.001a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.001a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
              </svg>
              All Items
            </button>
            {customCategories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={clsx(
                  'px-5 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all shadow-md hover:shadow-lg border-2 flex items-center gap-2',
                  selectedCategory === category.id
                    ? 'bg-gradient-to-r from-orange-600 to-orange-600 text-white border-orange-600'
                    : 'bg-white text-gray-700 border-gray-300'
                )}
              >
                {category.icon}
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Items */}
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
                className="bg-white rounded-xl shadow-md hover:shadow-lg border border-gray-200 overflow-hidden transition-all"
              >
                <div className="flex items-center gap-3 p-3">
                  <div className="flex-shrink-0 w-24 h-20">
                    <div className="w-full h-full bg-white rounded-xl shadow-lg flex items-center justify-center p-2 border border-gray-100">
                      <ElopiaLogo size="sm" />
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-black text-gray-900 mb-0.5">{item.name}</h3>
                    <p className="text-xs text-gray-600 line-clamp-1">{item.description}</p>
                    {item.options && item.options.trim() && (
                      <div className="mt-1 flex items-center gap-1">
                        <svg className="w-3 h-3 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                        <span className="text-xs text-orange-700 font-semibold">
                          {item.options.split(',').length} options
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <div className="text-right">
                      <p className="text-xl font-black text-orange-700 leading-none">{item.price.toFixed(0)}</p>
                      <p className="text-xs font-bold text-orange-600">ብር</p>
                    </div>
                    
                    {item.options && item.options.trim() ? (
                      <div className="flex flex-col gap-1.5 w-full max-w-[200px]">
                        <div className="relative">
                          <select
                            value={selectedOptions[item.id] || ''}
                            onChange={(e) => setSelectedOptions(prev => ({ ...prev, [item.id]: e.target.value }))}
                            className="w-full px-3 pr-7 py-1.5 bg-white border border-orange-400 rounded-lg text-gray-900 font-semibold text-xs appearance-none cursor-pointer focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-200 transition-all shadow-sm"
                          >
                            <option value="" disabled>Choose...</option>
                            {item.options.split(',').map((option, idx) => {
                              const trimmedOption = option.trim();
                              if (!trimmedOption) return null;
                              return (
                                <option key={idx} value={trimmedOption} className="font-semibold">
                                  {trimmedOption}
                                </option>
                              );
                            })}
                          </select>
                          <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                            <svg className="w-3.5 h-3.5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                            </svg>
                          </div>
                        </div>
                        
                        <button
                          onClick={() => handleAddToCart(item)}
                          disabled={!selectedOptions[item.id]}
                          className={`w-full px-4 py-2 rounded-lg font-bold text-xs transition-all shadow-md flex items-center justify-center gap-1.5 ${
                            selectedOptions[item.id]
                              ? 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white hover:shadow-lg transform active:scale-95'
                              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          }`}
                        >
                          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                          </svg>
                          <span>Add</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleAddToCart(item)}
                        className="w-full max-w-[200px] px-6 py-2 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-lg font-bold text-xs shadow-md hover:shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-1.5"
                      >
                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                        </svg>
                        <span>Add</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 bg-white rounded-xl shadow-md border border-gray-200 p-10 text-center mx-3">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-3">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <p className="text-gray-600 font-semibold text-base">No items found</p>
            <p className="text-gray-500 text-sm mt-1">Try adjusting your search or filters</p>
          </div>
        )}

        {/* 🔥 MINIMIZED YOUR ORDER SECTION - Shows all cart items */}
        {cartItems.length > 0 && (
          <div className="mt-6 mb-4 px-3">
            <div className="bg-white rounded-xl shadow-lg border-2 border-orange-200 overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                  </svg>
                  <h3 className="text-base font-black text-white">Your Order</h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-white text-sm font-bold">{cartCount} items</span>
                  <button
                    onClick={() => setShowCart(!showCart)}
                    className="text-white hover:text-orange-100 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {showCart ? (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      )}
                    </svg>
                  </button>
                </div>
              </div>

              {/* Collapsible Cart Items */}
              {showCart && (
                <div className="p-3 space-y-2 max-h-64 overflow-y-auto">
                  {cartItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                      {/* Item Details */}
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-gray-900 truncate">{item.name}</p>
                        {item.selectedOption && (
                          <p className="text-xs text-gray-600">({item.selectedOption})</p>
                        )}
                        <p className="text-xs text-orange-600 font-bold mt-0.5">
                          {item.price.toFixed(0)} ብር × {item.quantity} = {(item.price * item.quantity).toFixed(0)} ብር
                        </p>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          onClick={() => handleUpdateQuantity(idx, -1)}
                          className="w-7 h-7 bg-orange-100 hover:bg-orange-200 rounded-full flex items-center justify-center font-bold text-orange-600 transition-colors"
                        >
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                          </svg>
                        </button>
                        <span className="w-6 text-center font-bold text-sm">{item.quantity}</span>
                        <button
                          onClick={() => handleUpdateQuantity(idx, 1)}
                          className="w-7 h-7 bg-orange-100 hover:bg-orange-200 rounded-full flex items-center justify-center font-bold text-orange-600 transition-colors"
                        >
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleRemoveFromCart(idx)}
                          className="w-7 h-7 bg-red-100 hover:bg-red-200 rounded-full flex items-center justify-center transition-colors ml-1"
                        >
                          <svg className="w-3 h-3 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Total & Place Order */}
              <div className="border-t-2 border-orange-200 p-4 bg-gradient-to-br from-orange-50 to-white">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gray-700 font-bold">Total Amount</span>
                  <span className="text-2xl font-black text-orange-600">{cartTotal.toFixed(0)} ብር</span>
                </div>
                <button
                  onClick={handlePlaceOrder}
                  disabled={isProcessing}
                  className={`w-full py-3 rounded-xl font-black text-base shadow-lg transition-all flex items-center justify-center gap-2 ${
                    isProcessing
                      ? 'bg-gray-400 cursor-not-allowed text-white'
                      : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white transform active:scale-98'
                  }`}
                >
                  {isProcessing ? (
                    <>
                      <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                      </svg>
                      <span>Place Order • {cartTotal.toFixed(0)} ብር</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 🔥 FLOATING CALL WAITER BUTTON */}
        <div className={`fixed left-1/2 transform -translate-x-1/2 z-40 transition-all duration-300 ${
          cartItems.length > 0 ? 'bottom-8' : 'bottom-8'
        }`}>
          <button
            onClick={handleCallWaiter}
            className="group relative overflow-hidden rounded-full shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-110 active:scale-95"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700"></div>
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent transform -skew-x-12 animate-shine"></div>
            </div>
            <div className="relative px-6 py-4 flex items-center gap-3">
              <div className="transform group-hover:scale-110 transition-transform duration-300 filter drop-shadow-lg">
                <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                </svg>
              </div>
              <div className="text-left">
                <p className="text-lg font-black text-white drop-shadow-md leading-tight">
                  Call Waiter
                </p>
                <p className="text-xs text-white/90 font-semibold">
                  Tap for help
                </p>
              </div>
            </div>
          </button>
        </div>

        {/* Shopping Cart Modal - REMOVED, using minimized section instead */}

        {/* Order Success Toast */}
        {showOrderSuccess && (
          <div className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50 animate-slide-down-fade">
            <div className="bg-green-500 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border-2 border-green-600">
              <div className="flex-shrink-0">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="font-black text-lg">Order Placed!</p>
                <p className="text-sm text-green-100 font-medium">Your waiter has been notified</p>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* CSS Animations */}
      <style>{`
        @keyframes shine {
          from {
            transform: translateX(-100%) skewX(-12deg);
          }
          to {
            transform: translateX(200%) skewX(-12deg);
          }
        }

        .animate-shine {
          animation: shine 2s ease-in-out infinite;
        }

        @keyframes slide-down-fade {
          from {
            opacity: 0;
            transform: translate(-50%, -20px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }

        .animate-slide-down-fade {
          animation: slide-down-fade 0.5s ease-out;
        }

        @keyframes drift {
          from {
            transform: translate(0, 0);
          }
          to {
            transform: translate(50px, 50px);
          }
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};

export default CustomerMenuPage;
