import React, { useState } from 'react';
import { useOrderContext } from '../contexts/OrderContext';
import clsx from 'clsx';
import SystemLogo from '../components/SystemLogo';
import { ElopiaLogo } from '../components/ElopiaLogo';
import { NewOrderBanner } from '../components/NewOrderBanner';
import { OrderDateTime } from '../components/OrderDateTime';
import { playKitchenOrderSound, stopNotificationSound, initSoundSystem } from '../services/soundNotification';
import { playVoiceNotification, stopVoiceNotification, initVoiceSystem } from '../services/voiceNotification';

interface KitchenTicket {
  id: string;
  orderNumber: string;
  items: string[];
  status: 'pending' | 'preparing' | 'ready' | 'completed';
  priority: 'low' | 'medium' | 'high';
  createdAt: Date;
  estimatedTime: number;
}

const Kitchen2Page: React.FC = () => {
  const { useKitchen2Orders, updateOrderStatus, deleteOrder, orders } = useOrderContext();
  const kitchenOrders = useKitchen2Orders();
  const [activeTab, setActiveTab] = useState<'active' | 'delivered'>('active');
  const [waiterNames, setWaiterNames] = useState<Record<string, string>>({});
  const [tableNumbers, setTableNumbers] = useState<Record<string, string>>({});
  
  // 🔥 Function to create waiter notification when order is ready
  const createWaiterNotification = async (order: any) => {
    try {
      const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const apiUrl = isLocalhost 
        ? 'http://localhost:3001/api/waiter-notifications'
        : 'https://elopiacoffe.onrender.com/api/waiter-notifications';
      
      const notification = {
        orderId: order.id || order._id,
        orderNumber: order.orderNumber,
        tableNumber: order.tableNumber,
        waiterId: order.createdBy,
        tableId: order.tableId,
        items: order.items || [],
      };
      
      console.log('[KITCHEN2] 🔔🔔🔔 Creating waiter notification:');
      console.log('   - Order ID:', order.id || order._id);
      console.log('   - Order Number:', order.orderNumber);
      console.log('   - Table:', order.tableNumber);
      console.log('   - Waiter ID (createdBy):', order.createdBy);
      console.log('   - Full notification payload:', JSON.stringify(notification, null, 2));
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(notification),
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('[KITCHEN2] ✅✅✅ Notification created successfully!');
        console.log('   - Response data:', JSON.stringify(data, null, 2));
        console.log('   - Notification ID:', data.data?._id || data._id);
      } else {
        const errorText = await response.text();
        console.error('[KITCHEN2] ❌❌❌ Failed to create notification!');
        console.error('   - Status:', response.status);
        console.error('   - Error:', errorText);
      }
    } catch (error) {
      console.error('[KITCHEN2] ❌ Error creating notification:', error);
    }
  };
  
  // New Order Banner State - Use localStorage for persistence
  const [dismissedOrderIds, setDismissedOrderIds] = useState<Set<string>>(() => {
    // 🔥 AGGRESSIVE FIX: Clear old dismissed orders on mount (older than 1 hour)
    try {
      const stored = localStorage.getItem('kitchen2_dismissed_orders');
      const storedTimestamp = localStorage.getItem('kitchen2_dismissed_orders_timestamp');
      
      if (stored && storedTimestamp) {
        const timestamp = parseInt(storedTimestamp, 10);
        const oneHourAgo = Date.now() - (60 * 60 * 1000);
        
        // If data is older than 1 hour, clear it
        if (timestamp < oneHourAgo) {
          console.log('[KITCHEN2] 🔥 Clearing old dismissed orders (older than 1 hour)');
          localStorage.removeItem('kitchen2_dismissed_orders');
          localStorage.removeItem('kitchen2_dismissed_orders_timestamp');
          return new Set();
        }
        
        return new Set(JSON.parse(stored));
      }
    } catch (err) {
      console.error('[KITCHEN2] Error loading dismissed orders:', err);
    }
    
    return new Set();
  });
  const [newOrders, setNewOrders] = useState<any[]>([]);
  const [previousOrderCount, setPreviousOrderCount] = useState(0);

  // Initialize sound system on mount
  React.useEffect(() => {
    initSoundSystem();
    initVoiceSystem(); // 🔥 Initialize voice notifications
    console.log('[KITCHEN2] Sound and voice notification systems initialized');
    
    // 🔥🔥🔥 ULTRA AGGRESSIVE: Force enable audio immediately
    const forceEnableAudio = async () => {
      try {
        // Create a silent audio and play it to unlock audio
        const silentAudio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSyH0PPUhzYIF2Sz7OihUBELTKXh8bllHAU2jdXxy3ksBSh9y/HajDwKFF+46+yoVRQLSKDh8r5tIQUshdDz1Yc2CBlltO3qoVARDUyn4PG5Zh0GNo3V8ct5LAUpfsvx2ow9ChRfuOvtqVYUC0ig4fK+bSIFLIXQ89WHNggZZLTt6qFQEQ1Mp+DxuWYdBjaN1fHLeSw=');
        silentAudio.volume = 0.01;
        await silentAudio.play();
        console.log('[KITCHEN2] ✅ Audio UNLOCKED');
      } catch (err) {
        console.warn('[KITCHEN2] Audio unlock failed:', err);
      }
    };
    
    // Try unlocking immediately
    forceEnableAudio();
    
    // Also try on first click/touch
    const unlock = () => {
      forceEnableAudio();
      document.removeEventListener('click', unlock);
      document.removeEventListener('touchstart', unlock);
    };
    document.addEventListener('click', unlock, { once: true });
    document.addEventListener('touchstart', unlock, { once: true });
  }, []);

  // Save dismissed orders to localStorage whenever they change
  React.useEffect(() => {
    localStorage.setItem('kitchen2_dismissed_orders', JSON.stringify([...dismissedOrderIds]));
    localStorage.setItem('kitchen2_dismissed_orders_timestamp', Date.now().toString());
  }, [dismissedOrderIds]);

  // Fetch waiter names and table numbers when component mounts or orders change
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const apiUrl = window.location.hostname === 'localhost' 
          ? 'http://localhost:3001'
          : 'https://elopiacoffe.onrender.com';
        
        // Fetch waiter names
        const waiterIds = [...new Set(kitchenOrders.map(o => o.createdBy).filter(Boolean))];
        if (waiterIds.length > 0) {
          const userResponse = await fetch(`${apiUrl}/api/users`);
          if (userResponse.ok) {
            const userData = await userResponse.json();
            const users = userData.data || [];
            
            // Create a map of waiter ID to waiter name
            const nameMap: Record<string, string> = {};
            users.forEach((user: any) => {
              const userId = user._id || user.id;
              const name = user.firstName 
                ? `${user.firstName} ${user.lastName || ''}`.trim()
                : user.username || user.name || 'Unknown';
              nameMap[userId] = name;
            });
            
            setWaiterNames(nameMap);
            console.log('[Kitchen2] Loaded waiter names:', nameMap);
          }
        }

        // Fetch table numbers
        const tableIds = [...new Set(kitchenOrders.map(o => o.tableId).filter(Boolean))];
        if (tableIds.length > 0) {
          const tableResponse = await fetch(`${apiUrl}/api/tables`);
          if (tableResponse.ok) {
            const tableData = await tableResponse.json();
            const tables = tableData.data || [];
            
            // Create a map of table ID to table number
            const numberMap: Record<string, string> = {};
            tables.forEach((table: any) => {
              const tableId = table._id || table.id;
              numberMap[tableId] = table.tableNumber || table.number || 'Unknown';
            });
            
            setTableNumbers(numberMap);
            console.log('[Kitchen2] Loaded table numbers:', numberMap);
          }
        }
      } catch (error) {
        console.error('[Kitchen2] Error fetching data:', error);
      }
    };
    
    fetchData();
  }, [kitchenOrders.length]); // Re-fetch when order count changes

  // AUTO-DISMISS completed orders from banner (AGGRESSIVE FIX)
  React.useEffect(() => {
    // Find all completed order IDs
    const completedOrderIds = kitchenOrders
      .filter(order => order && order.id && order.status === 'completed')
      .map(order => order.id);
    
    // Also check for 'ready' status orders that might be stuck (force dismiss after 30s)
    const readyOrderIds = kitchenOrders
      .filter(order => order && order.id && order.status === 'ready')
      .map(order => order.id);
    
    // Auto-dismiss all completed orders
    if (completedOrderIds.length > 0) {
      setDismissedOrderIds(prev => {
        const newSet = new Set(prev);
        completedOrderIds.forEach(id => newSet.add(id));
        return newSet;
      });
      console.log('[KITCHEN2] 🔥 AUTO-DISMISSED completed orders:', completedOrderIds);
    }
    
    // 🔥 Kitchen should see: paid (new from cashier), preparing, ready, completed
    // Only dismiss 'pending' orders (not yet paid by cashier)
    const pendingIds = kitchenOrders
      .filter(order => order && order.id && order.status === 'pending')
      .map(order => order.id);
    
    if (pendingIds.length > 0) {
      setDismissedOrderIds(prev => {
        const newSet = new Set(prev);
        pendingIds.forEach(id => newSet.add(id));
        return newSet;
      });
      console.log('[KITCHEN2] 🔥 AUTO-DISMISSED pending orders (not paid yet):', pendingIds);
    }
  }, [kitchenOrders]);

  // Detect new orders and show banner (only for preparing status - new orders ready to cook)
  React.useEffect(() => {
    // Get unique preparing orders by ID (prevent duplicates)
    const uniqueOrdersMap = new Map<string, any>();
    kitchenOrders
      .filter(order => order && order.id && order.status === 'preparing' && !dismissedOrderIds.has(order.id))
      .forEach(order => {
        uniqueOrdersMap.set(order.id, order);
      });
    
    const preparingOrders = Array.from(uniqueOrdersMap.values());
    
    const ordersForBanner = preparingOrders.map(order => ({
      id: order.id,
      orderNumber: order.orderNumber || (order.id ? order.id.slice(0, 8) : 'N/A'),
      tableNumber: getTableNumberForOrder(order),
      waiterName: getWaiterNameForOrder(order),
      timestamp: order.createdAt || new Date(),
      items: order.items || []
    }));
    
    setNewOrders(ordersForBanner);
    
    // Track order count for detecting NEW orders
    const currentOrderCount = ordersForBanner.length;
    
    console.log('[KITCHEN2] 🔥 Order count check:', {
      current: currentOrderCount,
      previous: previousOrderCount,
      hasOrders: currentOrderCount > 0,
      isNewOrder: currentOrderCount > previousOrderCount
    });
    
    // 🔥 PLAY SOUND ONLY FOR NEW ORDERS (not repeating for existing ones)
    if (currentOrderCount > previousOrderCount) {
      console.log('[KITCHEN2] 🔥🔥🔥 NEW ORDER DETECTED! Playing voice notification. Orders:', ordersForBanner.map(o => o.orderNumber));
      
      // Get the newest order (last one in the list)
      const newestOrder = ordersForBanner[ordersForBanner.length - 1];
      
      // 🔥🔥🔥 BUILD VOICE MESSAGE: "New order [items in English]"
      // 🔥 AGGRESSIVE FIX: Remove "/" slash from item names for cleaner voice
      const itemNames = newestOrder.items
        .map((item: any) => item.name.replace(/\s*\/\s*/g, ' ')) // Remove all "/" and surrounding spaces
        .join(', ');
      const voiceText = `New order. ${itemNames}`;
      
      console.log('[KITCHEN2] 🔊 Voice message:', voiceText);
      
      // Play voice notification with English menu items
      playVoiceNotification('kitchen2-new-order', voiceText, 8000); // Repeat every 8 seconds
      
      // Also play kitchen sound (beep)
      playKitchenOrderSound();
      
      console.log('[KITCHEN2] ✅ Notification triggered for order:', newestOrder.orderNumber);
      
    } else if (currentOrderCount === 0 && previousOrderCount > 0) {
      // Orders cleared - stop any ongoing sounds
      console.log('[KITCHEN2] All orders cleared, stopping notifications');
      stopNotificationSound('kitchen2-new-order');
      stopVoiceNotification('kitchen2-new-order');
    } else {
      console.log('[KITCHEN2] No new orders (count unchanged), skipping sound');
    }
    
    setPreviousOrderCount(currentOrderCount);
  }, [kitchenOrders, dismissedOrderIds, waiterNames, tableNumbers]);

  // Dismiss a new order banner and persist to localStorage
  const handleDismissOrder = (orderId: string) => {
    setDismissedOrderIds(prev => {
      const newSet = new Set([...prev, orderId]);
      return newSet;
    });
  };

  // Get waiter name from order's createdBy field
  const getWaiterNameForOrder = (order: any): string => {
    // 🔥🔥🔥 AGGRESSIVE FIX: NEVER show MongoDB ObjectId - always show readable name
    
    // PRIORITY 1: Use createdByName if available (stored with order)
    if (order.createdByName && order.createdByName !== 'Unknown Waiter') {
      return order.createdByName;
    }
    
    // PRIORITY 2: Look up by createdBy ID
    const waiterId = order.createdBy;
    
    if (!waiterId || waiterId === 'system') {
      return 'System';
    }
    
    // PRIORITY 3: Look up waiter name from our fetched map
    const foundName = waiterNames[waiterId];
    if (foundName) {
      return foundName;
    }
    
    // 🔥🔥 FINAL FALLBACK: NEVER show ObjectId - show "Unknown Waiter" instead
    console.warn('[Kitchen2] ⚠️ Could not resolve waiter name for ID:', waiterId);
    return 'Unknown Waiter';
  };

  // Get table number from order's tableId field
  const getTableNumberForOrder = (order: any): string => {
    const tableId = order.tableId;
    
    if (!tableId) {
      return 'Unknown';
    }
    
    // Look up table number from our fetched map
    return tableNumbers[tableId] || 'Unknown';
  };

  // 🔥🔥 AGGRESSIVE FIX: Kitchen only cares about kitchen status (not payment status)
  // Kitchen statuses: pending, preparing, ready, completed
  // Payment is tracked separately in paymentStatus field
  const paidTickets = 0; // Not used anymore
  const preparingTickets = kitchenOrders.filter(o => o.status === 'preparing').length;
  const readyTickets = kitchenOrders.filter(o => o.status === 'ready').length;
  const completedTickets = kitchenOrders.filter(o => o.status === 'completed').length;

  // Active orders: pending, preparing, ready (kitchen is working on them)
  const activeOrders = kitchenOrders.filter(o => o.status !== 'completed');
  
  // Completed orders: only 'completed' status, filtered by kitchen2
  const completedOrders = kitchenOrders.filter(o => {
    const isCompleted = o.status === 'completed';
    const isKitchen2 = o.assignedKitchen === 'kitchen2';
    console.log(`[KITCHEN2] Order ${o.orderNumber}: status=${o.status}, assignedKitchen=${o.assignedKitchen}, paymentStatus=${o.paymentStatus}, isCompleted=${isCompleted}, isKitchen2=${isKitchen2}`);
    return isCompleted && isKitchen2;
  });
  
  console.log(`[KITCHEN2] 🔥 Delivered section - Total completed: ${kitchenOrders.filter(o => o.status === 'completed').length}, Kitchen2 only: ${completedOrders.length}`);

  // Completion rate: completed orders / total orders (excludes paid orders)
  const totalOrdersForCompletion = kitchenOrders.length;
  const completionRate = totalOrdersForCompletion > 0 
    ? ((completedTickets / totalOrdersForCompletion) * 100).toFixed(0)
    : 0;

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-700 border-red-300';
      case 'medium':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'low':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-orange-100 text-orange-700';
      case 'preparing':
        return 'bg-orange-100 text-orange-700';
      case 'ready':
        return 'bg-orange-100 text-orange-700';
      case 'completed':
        return 'bg-gray-100 text-gray-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="min-h-screen bg-white pb-24">
      {/* New Order Banner */}
      <NewOrderBanner orders={newOrders} onDismiss={handleDismissOrder} />
      
      <div className="w-full px-4 py-2 lg:px-8 lg:py-4">{/* HEADER - Professional with Centered Title */}
        <div className="mb-4 lg:mb-6">
          <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100 lg:p-5 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-3">
              {/* Left Section: Logo Only */}
              <div className="flex items-center gap-3 flex-shrink-0">
                <ElopiaLogo size="xl" showGlow />
              </div>
              {/* Title - Center */}
              <div className="flex-1 text-center">
                <h1 className="text-xl font-black bg-gradient-to-r from-orange-600 to-orange-600 bg-clip-text text-transparent lg:text-3xl">
                  2nd Kitchen Dashboard
                </h1>
                <p className="text-xs text-gray-600 font-medium lg:text-sm">ELOPIA Coffee - Order Preparation</p>
              </div>
              {/* Icon - Right */}
              <div className="p-2.5 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl lg:p-3 shadow-lg flex-shrink-0">
                <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                  <path fillRule="evenodd" d="M4 5a2 2 0 012-2 1 1 0 000 2H3a1 1 0 00-1 1v10a1 1 0 001 1h14a1 1 0 001-1V6a1 1 0 00-1-1h-3a1 1 0 000-2 2 2 0 00-2-2H6a2 2 0 00-2 2zm9 6a1 1 0 11-2 0 1 1 0 012 0z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* TABS - Larger and More Prominent */}
        <div className="flex gap-2 mb-4 lg:gap-3 lg:mb-6">
          <button
            onClick={() => setActiveTab('active')}
            className={clsx(
              'flex-1 px-4 py-3 lg:px-6 lg:py-4 text-sm lg:text-lg font-bold transition-all rounded-xl flex items-center justify-center gap-2 lg:gap-3 shadow-sm',
              activeTab === 'active'
                ? 'text-white bg-gradient-to-r from-orange-600 to-orange-600 shadow-lg'
                : 'text-gray-600 bg-white border-2 border-gray-200 hover:border-orange-400 hover:text-orange-600'
            )}
          >
            <svg className="w-5 h-5 lg:w-6 lg:h-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
              <path fillRule="evenodd" d="M4 5a2 2 0 012-2 1 1 0 000 2H3a1 1 0 00-1 1v10a1 1 0 001 1h14a1 1 0 001-1V6a1 1 0 00-1-1h-3a1 1 0 000-2 2 2 0 00-2-2H6a2 2 0 00-2 2zm9 6a1 1 0 11-2 0 1 1 0 012 0z" clipRule="evenodd" />
            </svg>
            <span>Active Orders</span>
            <span className={clsx(
              'ml-1 lg:ml-2 rounded-full px-2.5 py-1 lg:px-3 lg:py-1.5 text-xs lg:text-sm font-bold',
              activeTab === 'active'
                ? 'bg-white/20 text-white'
                : 'bg-orange-100 text-orange-700'
            )}>
              {activeOrders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('delivered')}
            className={clsx(
              'flex-1 px-4 py-3 lg:px-6 lg:py-4 text-sm lg:text-lg font-bold transition-all rounded-xl flex items-center justify-center gap-2 lg:gap-3 shadow-sm',
              activeTab === 'delivered'
                ? 'text-white bg-gradient-to-r from-orange-600 to-orange-600 shadow-lg'
                : 'text-gray-600 bg-white border-2 border-gray-200 hover:border-orange-400 hover:text-orange-600'
            )}
          >
            <svg className="w-5 h-5 lg:w-6 lg:h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span>Delivered</span>
            <span className={clsx(
              'ml-1 lg:ml-2 rounded-full px-2.5 py-1 lg:px-3 lg:py-1.5 text-xs lg:text-sm font-bold',
              activeTab === 'delivered'
                ? 'bg-white/20 text-white'
                : 'bg-orange-100 text-orange-700'
            )}>
              {completedTickets}
            </span>
          </button>
        </div>

        {/* KPI STATS - Professional Horizontal Cards */}
        {activeTab === 'active' ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-4 lg:mb-6">
            {/* Pending */}
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500 font-semibold uppercase">New Orders (Paid)</p>
                  <p className="text-2xl lg:text-3xl font-bold text-gray-900">{preparingTickets}</p>
                </div>
              </div>
            </div>

            {/* Preparing */}
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 12v3c0 1.657 3.134 3 7 3s7-1.343 7-3v-3c0 1.657-3.134 3-7 3s-7-1.343-7-3z" />
                    <path d="M3 7v3c0 1.657 3.134 3 7 3s7-1.343 7-3V7c0 1.657-3.134 3-7 3S3 8.657 3 7z" />
                    <path d="M17 5c0 1.657-3.134 3-7 3S3 6.657 3 5s3.134-3 7-3 7 1.343 7 3z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500 font-semibold uppercase">Preparing</p>
                  <p className="text-2xl lg:text-3xl font-bold text-gray-900">{preparingTickets}</p>
                </div>
              </div>
            </div>

            {/* Ready */}
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500 font-semibold uppercase">Ready</p>
                  <p className="text-2xl lg:text-3xl font-bold text-gray-900">{readyTickets}</p>
                </div>
              </div>
            </div>

            {/* Total */}
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500 font-semibold uppercase">Total</p>
                  <p className="text-2xl lg:text-3xl font-bold text-gray-900">{activeOrders.length}</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 lg:gap-4 mb-4 lg:mb-6">
            {/* Completed */}
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500 font-semibold uppercase">Completed</p>
                  <p className="text-2xl lg:text-3xl font-bold text-gray-900">{completedTickets}</p>
                </div>
              </div>
            </div>

            {/* Total */}
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500 font-semibold uppercase">Total Orders</p>
                  <p className="text-2xl lg:text-3xl font-bold text-gray-900">{kitchenOrders.length}</p>
                </div>
              </div>
            </div>

            {/* Success Rate */}
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500 font-semibold uppercase">Success Rate</p>
                  <p className="text-2xl lg:text-3xl font-bold text-gray-900">{completionRate}%</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Content - Active or Delivered Orders */}
        <div className="space-y-3">
          {activeTab === 'active' ? (
            // ACTIVE ORDERS
            activeOrders.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <p className="text-gray-600 font-medium text-lg">No active orders</p>
                <p className="text-gray-500 text-sm mt-1">All orders are completed!</p>
              </div>
            ) : (
              activeOrders.map((order) => (
                <div
                  key={order.id}
                  className={clsx(
                    'rounded-2xl shadow-lg hover:shadow-2xl overflow-hidden transition-all border-l-8',
                    {
                      'bg-gradient-to-r from-yellow-50 to-yellow-50 border-yellow-500': order.status === 'preparing',
                      'bg-gradient-to-r from-orange-50 to-orange-50 border-orange-500': order.status === 'preparing',
                      'bg-gradient-to-r from-blue-50 to-blue-50 border-blue-500': order.status === 'ready',
                    }
                  )}
                >
                  <div className="p-6">
                    {/* Header Row: Status + Table (🔥 REMOVED ORDER NUMBER) */}
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-4">
                        {/* Status Badge */}
                        <span className={clsx(
                          'px-5 py-2 rounded-full text-xs font-black uppercase tracking-wider shadow-md',
                          {
                            'bg-yellow-500 text-white': order.status === 'paid',
                            'bg-orange-500 text-white': order.status === 'preparing',
                            'bg-blue-500 text-white': order.status === 'ready',
                          }
                        )}>
                          {order.status === 'preparing' ? 'PREPARING' : order.status.toUpperCase()}
                        </span>
                      </div>
                      
                      {/* Table Badge */}
                      <div className="flex items-center gap-2 bg-white px-5 py-3 rounded-xl shadow-md border-2 border-orange-400">
                        <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                        </svg>
                        <span className="text-xl font-black text-orange-900">
                          Table {getTableNumberForOrder(order)}
                        </span>
                      </div>
                    </div>

                    {/* Items + Action Row */}
                    <div className="flex items-center justify-between gap-6">
                      {/* Items List - Simplified */}
                      <div className="flex-1 space-y-2.5">
                        {order.items.map((item, idx) => (
                          <div 
                            key={idx} 
                            className="flex items-center gap-4 bg-white px-5 py-3.5 rounded-xl shadow-sm hover:shadow-md transition-all"
                          >
                            {/* Number Badge */}
                            <div className={clsx(
                              'w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 font-black text-white text-sm shadow-md',
                              {
                                'bg-yellow-500': order.status === 'paid',
                                'bg-orange-500': order.status === 'preparing',
                                'bg-blue-500': order.status === 'ready',
                              }
                            )}>
                              {idx + 1}
                            </div>
                            
                            {/* Item Name - 🔥🔥 EXTRA BOLD */}
                            <p className="text-2xl font-black text-gray-900 flex-1">{item.name}</p>
                            
                            {/* Quantity */}
                            <span className={clsx(
                              'px-4 py-2 rounded-xl text-base font-black shadow-sm',
                              {
                                'bg-yellow-100 text-yellow-700': order.status === 'preparing',
                                'bg-orange-100 text-orange-700': order.status === 'preparing',
                                'bg-blue-100 text-blue-700': order.status === 'ready',
                              }
                            )}>
                              × {item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Action Button - Vertical - 🔥 REMOVED START BUTTON */}
                      <div className="flex-shrink-0">
                        {/* 🔥🔥 AGGRESSIVE: Auto-start 'paid' orders, show READY button for 'paid' OR 'preparing' */}
                        {(order.status === 'paid' || order.status === 'preparing') && (
                          <>
                            <button
                              onClick={async () => {
                                console.log('🚀 [KITCHEN2-FAST] READY button clicked');
                                const startTime = performance.now();
                                
                                const orderId = order.id || order._id;
                                const targetStatus = 'ready'; // Go straight to ready
                                
                                try {
                                  // 🔥🔥🔥 ULTRA AGGRESSIVE: Emit ORDER_BECAME_READY event BEFORE updating status
                                  console.log('🔥🔥🔥 [KITCHEN2] Emitting ORDER_BECAME_READY event for waiter');
                                  const readyEvent = new CustomEvent('ORDER_BECAME_READY', {
                                    detail: { order: { ...order, status: 'ready' } },
                                    bubbles: true
                                  });
                                  window.dispatchEvent(readyEvent);
                                  console.log('✅ [KITCHEN2] ORDER_BECAME_READY event dispatched');
                                  
                                  // 🚀 PARALLEL: Update status AND create notification at same time!
                                  await Promise.all([
                                    updateOrderStatus(orderId, targetStatus),
                                    createWaiterNotification(order).catch(err => console.warn('[KITCHEN2-FAST] Notification failed (non-critical):', err))
                                  ]);
                                  
                                  const endTime = performance.now();
                                  console.log(`✅ [KITCHEN2-FAST] Ready completed in ${(endTime - startTime).toFixed(0)}ms`);
                                } catch (err) {
                                  console.error('❌ [KITCHEN2-FAST] Error:', err);
                                }
                              }}
                              className="px-10 py-5 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white rounded-2xl font-black text-xl shadow-xl hover:shadow-2xl transition-all uppercase tracking-wide"
                            >
                              Ready
                            </button>
                            {/* DELETE BUTTON - For preparing/paid orders */}
                            <button
                              onClick={async () => {
                                const orderId = order.id || order._id;
                                const orderNumber = order.orderNumber || orderId.slice(0, 8);
                                
                                if (window.confirm(`Delete order ${orderNumber}?\n\nThis cannot be undone.`)) {
                                  try {
                                    console.log('[KITCHEN2] Deleting order:', orderId);
                                    await deleteOrder(orderId);
                                    console.log('[KITCHEN2] ✅ Order deleted successfully');
                                  } catch (err: any) {
                                    console.error('[KITCHEN2] ❌ Delete failed:', err);
                                    alert(`Failed to delete order: ${err.message || 'Unknown error'}`);
                                  }
                                }
                              }}
                              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                              </svg>
                              Delete
                            </button>
                          </>
                        )}
                        {order.status === 'ready' && (
                          <>
                            <button
                              onClick={async () => {
                                console.log('🚀 [KITCHEN2-FAST] COMPLETE button clicked');
                                const startTime = performance.now();
                                
                                const orderId = order.id || order._id;
                                
                                // Dismiss banner immediately (optimistic UI)
                                handleDismissOrder(orderId);
                                
                                try {
                                  // 🔥🔥🔥 AGGRESSIVE: Emit global event to STOP waiter audio IMMEDIATELY
                                  console.log('🔥🔥🔥 [KITCHEN2] Emitting ORDER_COMPLETED event to stop waiter audio');
                                  const completedEvent = new CustomEvent('ORDER_COMPLETED', {
                                    detail: { orderId, orderNumber: order.orderNumber },
                                    bubbles: true
                                  });
                                  window.dispatchEvent(completedEvent);
                                  
                                  // 🚀 Just update status - notification not needed for complete
                                  await updateOrderStatus(orderId, 'completed');
                                  
                                  const endTime = performance.now();
                                  console.log(`✅ [KITCHEN2-FAST] Complete in ${(endTime - startTime).toFixed(0)}ms`);
                                } catch (err) {
                                  console.error('❌ [KITCHEN2-FAST] Error:', err);
                                }
                              }}
                              className="px-10 py-5 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-2xl font-black text-xl shadow-xl hover:shadow-2xl transition-all uppercase tracking-wide"
                            >
                              Complete
                            </button>
                            {/* DELETE BUTTON - For ready orders */}
                            <button
                              onClick={async () => {
                                const orderId = order.id || order._id;
                                const orderNumber = order.orderNumber || orderId.slice(0, 8);
                                
                                if (window.confirm(`Delete order ${orderNumber}?\n\nThis cannot be undone.`)) {
                                  try {
                                    console.log('[KITCHEN2] Deleting order:', orderId);
                                    await deleteOrder(orderId);
                                    console.log('[KITCHEN2] ✅ Order deleted successfully');
                                  } catch (err: any) {
                                    console.error('[KITCHEN2] ❌ Delete failed:', err);
                                    alert(`Failed to delete order: ${err.message || 'Unknown error'}`);
                                  }
                                }
                              }}
                              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                              </svg>
                              Delete
                            </button>
                          </>
                        )}
                                const completedEvent = new CustomEvent('ORDER_COMPLETED', {
                                  detail: { orderId, orderNumber: order.orderNumber },
                                  bubbles: true
                                });
                                window.dispatchEvent(completedEvent);
                                
                                // 🚀 Just update status - notification not needed for complete
                                await updateOrderStatus(orderId, 'completed');
                                
                                const endTime = performance.now();
                                console.log(`✅ [KITCHEN2-FAST] Complete in ${(endTime - startTime).toFixed(0)}ms`);
                              } catch (err) {
                                console.error('❌ [KITCHEN2-FAST] Error:', err);
                              }
                            }}
                            className="px-10 py-5 bg-gradient-to-r from-gray-800 to-gray-900 hover:from-gray-900 hover:to-black text-white rounded-2xl font-black text-xl shadow-xl hover:shadow-2xl transition-all uppercase tracking-wide"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                    
                    {/* Waiter Info - Bottom (if exists) */}
                    {order.createdBy && (
                      <div className="mt-4 pt-4 border-t-2 border-white/50">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-2 text-gray-700">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                            </svg>
                            <span className="text-sm font-bold">Waiter: {getWaiterNameForOrder(order)}</span>
                          </div>
                          {/* 🔥 Ethiopian Date/Time Display */}
                          <OrderDateTime timestamp={order.createdAt} variant="compact" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )
          ) : (
            // DELIVERED ORDERS
            completedOrders.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <p className="text-gray-600 font-medium text-lg">No delivered orders yet</p>
                <p className="text-gray-500 text-sm mt-1">Completed orders will appear here</p>
              </div>
            ) : (
              completedOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-gradient-to-r from-gray-50 to-slate-50 rounded-2xl shadow-lg hover:shadow-2xl overflow-hidden transition-all border-l-8 border-gray-600"
                >
                  <div className="p-6">
                    {/* Header Row: Checkmark + Table + Time (?? REMOVED ORDER NUMBER) */}
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-4">
                        {/* Checkmark */}
                        <div className="w-14 h-14 bg-purple-500 rounded-full flex items-center justify-center shadow-lg">
                          <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                        
                        {/* Status Badge */}
                        <div>
                          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-black uppercase bg-gray-700 text-white shadow-md">
                            DELIVERED
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        {/* Table Badge */}
                        <div className="flex items-center gap-2 bg-white px-5 py-3 rounded-xl shadow-md border-2 border-orange-400">
                          <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                          </svg>
                          <span className="text-xl font-black text-orange-900">
                            Table {getTableNumberForOrder(order)}
                          </span>
                        </div>
                        
                        {/* 🔥 Ethiopian Date/Time Display */}
                        <OrderDateTime timestamp={order.createdAt} variant="compact" />
                      </div>
                    </div>

                    {/* Items List - Simplified */}
                    <div className="space-y-2.5">
                      {order.items.map((item, idx) => (
                        <div 
                          key={idx} 
                          className="flex items-center gap-4 bg-white px-5 py-3.5 rounded-xl shadow-sm hover:shadow-md transition-all"
                        >
                          {/* Number Badge */}
                          <div className="w-9 h-9 bg-gray-600 rounded-full flex items-center justify-center flex-shrink-0 font-black text-white text-sm shadow-md">
                            {idx + 1}
                          </div>
                          
                          {/* Item Name */}
                          <p className="text-2xl font-black text-gray-900 flex-1">{item.name}</p>
                          
                          {/* Quantity */}
                          <span className="px-4 py-2 bg-gray-200 text-gray-800 rounded-xl text-base font-black shadow-sm">
                            × {item.quantity}
                          </span>
                        </div>
                      ))}
                    </div>
                    
                    {/* Waiter Info - Bottom (if exists) */}
                    {order.createdBy && (
                      <div className="mt-4 pt-4 border-t-2 border-white/80">
                        <div className="flex items-center gap-2 text-gray-700">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                          </svg>
                          <span className="text-sm font-bold">Waiter: {getWaiterNameForOrder(order)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default Kitchen2Page;

