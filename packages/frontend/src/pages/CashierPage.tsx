import React, { useState } from 'react';
import { useOrderContext } from '../contexts/OrderContext';
import { useFinanceContext } from '../contexts/FinanceContext';
import { useAuthStore } from '../store/authStore'; // 🔥 Import auth store for role check
import clsx from 'clsx';
import SystemLogo from '../components/SystemLogo';
import { ElopiaLogo } from '../components/ElopiaLogo';
import { OrderDateTime } from '../components/OrderDateTime';

interface PaymentData {
  orderId: string;
  amount: number;
  selectedBank: string;
  transactionId: string;
  paymentReason: string;
  vatRate: number; // VAT percentage (default 15%)
  waiterName?: string;
  waiterId?: string;
}

const BANK_CATEGORIES = {
  cash: [
    { id: 'cash', name: 'Cash', fullName: 'Cash Payment', type: 'cash' },
  ],
  commercial: [
    { id: 'cbe', name: 'CBE', fullName: 'Commercial Bank of Ethiopia', type: 'commercial' },
    { id: 'awash', name: 'Awash', fullName: 'Awash International Bank', type: 'commercial' },
    { id: 'abysinia', name: 'Abysinia', fullName: 'Abysinia Bank', type: 'commercial' },
    { id: 'dashen', name: 'Dashen', fullName: 'Dashen Bank', type: 'commercial' },
    { id: 'siinqqe', name: 'Siinqqe', fullName: 'Siinqqe Bank', type: 'commercial' },
    { id: 'birhan', name: 'Birhan', fullName: 'Birhan Bank', type: 'commercial' },
    { id: 'wegagen', name: 'Wegagen', fullName: 'Wegagen Bank', type: 'commercial' },
    { id: 'copretive', name: 'Copretive', fullName: 'Copretive Bank', type: 'commercial' },
    { id: 'oromiya', name: 'Oromiya', fullName: 'Oromiya International Bank', type: 'commercial' },
  ],
  mobile: [
    { id: 'telebirr', name: 'Telebirr', fullName: 'Telebirr Mobile Money', type: 'mobile' },
    { id: 'mpessa', name: 'M-Pesa', fullName: 'M-Pesa Mobile Money', type: 'mobile' },
  ],
};

// Helper function to render bank icon
const getBankIcon = (bankType: string) => {
  if (bankType === 'cash') {
    return (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"/>
      </svg>
    );
  }
  if (bankType === 'mobile') {
    return (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path d="M4 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V2zm2 0v16h8V2H6z"/>
      </svg>
    );
  }
  // Commercial bank
  return (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2h2v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7zM8 12a1 1 0 100-2 1 1 0 000 2z"/>
    </svg>
  );
};

const CashierPage: React.FC = () => {
  const { getCashierOrders, updateOrderStatus, updateOrderPaymentStatus, deleteOrder } = useOrderContext();
  const { addTransaction, deleteTransaction, transactions } = useFinanceContext();
  const { user } = useAuthStore(); // 🔥 Get current user for role check
  const isAdmin = user?.role === 'admin'; // 🔥 Check if user is admin
  const cashierOrders = getCashierOrders() || [];
  const [filterTab, setFilterTab] = useState<'all' | 'pending' | 'completed'>('all');
  const [paymentModal, setPaymentModal] = useState(false);
  const [showBankDropdown, setShowBankDropdown] = useState(false);
  const [billType, setBillType] = useState<'with-bill' | 'without-bill'>('with-bill'); // 🔥 Bill type selection
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{ isOpen: boolean; order: any | null }>({ isOpen: false, order: null }); // 🔥 Delete confirmation modal
  const [adminPassword, setAdminPassword] = useState(''); // 🔥 Admin password input
  
  // 🔥🔥 AGGRESSIVE FIX: VAT rate from localStorage (default 0%, persists across sessions)
  const [savedVatRate, setSavedVatRate] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('cashier_vat_rate');
      if (stored) {
        const rate = parseFloat(stored);
        console.log('🔥 [CASHIER] Loaded saved VAT rate from localStorage:', rate);
        return rate;
      }
    } catch (err) {
      console.error('[CASHIER] Error loading VAT rate:', err);
    }
    console.log('🔥 [CASHIER] No saved VAT rate, using default: 0%');
    return 0; // 🔥 DEFAULT TO 0%
  });
  
  const [paymentData, setPaymentData] = useState<PaymentData>({
    orderId: '',
    amount: 0,
    selectedBank: '',
    transactionId: '',
    paymentReason: '',
    vatRate: savedVatRate, // 🔥 Use saved VAT rate
  });
  const [users, setUsers] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);

  // 🔥🔥 AGGRESSIVE FIX: Save VAT rate to localStorage whenever it changes
  const updateVatRate = (newRate: number) => {
    console.log('🔥🔥 [CASHIER] Saving VAT rate to localStorage:', newRate);
    localStorage.setItem('cashier_vat_rate', newRate.toString());
    setSavedVatRate(newRate);
    setPaymentData({ ...paymentData, vatRate: newRate });
  };

  // Fetch users and tables when component mounts or orders change
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const apiUrl = window.location.hostname === 'localhost' 
          ? 'http://localhost:3001'
          : 'https://elopiacoffe.onrender.com';
        
        // Fetch users
        const userResponse = await fetch(`${apiUrl}/api/users`);
        if (userResponse.ok) {
          const userData = await userResponse.json();
          const fetchedUsers = userData.data || [];
          setUsers(fetchedUsers);
          console.log('[Cashier] ✅ Users loaded:', fetchedUsers.length);
          console.log('[Cashier] 👥 Users:', fetchedUsers.map((u: any) => ({ 
            id: u._id || u.id, 
            name: `${u.firstName} ${u.lastName}`.trim() 
          })));
        }
        
        // Fetch tables
        const tableResponse = await fetch(`${apiUrl}/api/tables`);
        if (tableResponse.ok) {
          const tableData = await tableResponse.json();
          setTables(tableData.data || []);
        }
      } catch (error) {
        console.error('[Cashier] Error fetching data:', error);
      }
    };
    
    fetchData();
  }, [cashierOrders.length]);

  // Get waiter name from order's createdBy field or createdByName
  const getWaiterName = (createdBy: string, createdByName?: string) => {
    // 🔥🔥🔥 PRIORITY FIX: Use createdByName if available (populated during order creation)
    if (createdByName && createdByName !== 'Unknown Waiter') {
      return createdByName;
    }
    
    // Fallback: Try to look up from users array
    if (!createdBy || createdBy === 'system') return 'System';
    if (createdBy === 'migration') return 'Migration'; // 🔥 Handle migrated orders
    
    const user = users.find((u: any) => (u._id || u.id) === createdBy);
    
    console.log('🔍🔍🔍 [getWaiterName] Looking up:', {
      createdBy,
      createdByName,
      userFound: !!user,
      userName: user ? `${user.firstName} ${user.lastName}` : 'NOT FOUND',
      totalUsers: users.length
    });
    
    if (user) {
      return user.firstName 
        ? `${user.firstName} ${user.lastName || ''}`.trim()
        : user.username || user.name || 'Unknown Waiter';
    }
    
    // 🔥🔥 FINAL FALLBACK: NEVER show ObjectId - show "Unknown Waiter" instead
    console.warn('[Cashier] ⚠️ Could not resolve waiter name for ID:', createdBy);
    return 'Unknown Waiter';
  };

  // Get table number from order's tableId field
  const getTableNumber = (tableId: string) => {
    if (!tableId) return 'Unknown';
    const table = tables.find((t: any) => (t._id || t.id) === tableId);
    return table ? (table.tableNumber || table.number || 'Unknown') : 'Unknown';
  };

  // Get selected bank info
  const allBanks = [...BANK_CATEGORIES.cash, ...BANK_CATEGORIES.commercial, ...BANK_CATEGORIES.mobile];
  const selectedBankInfo = allBanks.find(b => b.id === paymentData.selectedBank);

  // VAT calculations - 🔥 AGGRESSIVE: Without bill = NO VAT, add VAT to subtotal
  const vatAmount = billType === 'without-bill' ? 0 : (paymentData.amount && paymentData.vatRate ? (paymentData.amount * paymentData.vatRate) / 100 : 0);
  const displaySubtotal = billType === 'without-bill' ? (paymentData.amount || 0) + ((paymentData.amount || 0) * (paymentData.vatRate || savedVatRate) / 100) : (paymentData.amount || 0);
  const totalWithVat = displaySubtotal + vatAmount;

  // Calculate statistics
  // 🔥🔥🔥 AGGRESSIVE: Cashier sees ALL orders from the moment waiter creates them
  // PREPARING = order just created, kitchen is working on it (shows in both cashier + kitchen)
  // READY = kitchen finished, waiter needs to pick up (shows in both cashier + kitchen)
  // COMPLETED = waiter picked up, delivered to customer (waiting for payment in cashier)
  // PAID = payment completed (kept for record)
  
  console.log('🔥 [CASHIER] All cashier orders:', cashierOrders.length);
  console.log('🔥 [CASHIER] Order statuses:', cashierOrders.map(o => `${o.orderNumber}:${o.status}`).join(', '));
  
  // Pending = orders waiting for payment (preparing, ready, completed)
  // 🔥🔥 CRITICAL FIX: Use paymentStatus field (not status)
  // Pending = orders not yet paid (paymentStatus !== 'paid' or undefined)
  const pendingOrders = cashierOrders.filter(o => {
    const isPending = o.paymentStatus !== 'paid';
    console.log(`🔥 [CASHIER] ${o.orderNumber} - paymentStatus: ${o.paymentStatus}, isPending: ${isPending}`);
    return isPending;
  });
  
  // Completed = paid orders (paymentStatus === 'paid')
  const completedOrders = cashierOrders.filter(o => {
    const isCompleted = o.paymentStatus === 'paid';
    console.log(`🔥 [CASHIER] ${o.orderNumber} - paymentStatus: ${o.paymentStatus}, isCompleted: ${isCompleted}`);
    return isCompleted;
  });
  
  console.log('🔥🔥 [CASHIER] PENDING orders (unpaid):', pendingOrders.length, pendingOrders.map(o => o.orderNumber));
  console.log('🔥🔥 [CASHIER] COMPLETED orders (paid, kept for record):', completedOrders.length, completedOrders.map(o => o.orderNumber));
  
  const totalRevenue = completedOrders.reduce((sum, order) => sum + order.totalAmount, 0);
  const pendingRevenue = pendingOrders.reduce((sum, order) => sum + order.totalAmount, 0);

  // Filter displayed orders
  const displayedOrders =
    filterTab === 'pending'
      ? pendingOrders
      : filterTab === 'completed'
        ? completedOrders
        : cashierOrders;

  // 🔥 GROUP ORDERS: Merge Kitchen1 & Kitchen2 orders from SAME "Send Order" click
  // Orders from same click have identical timestamps - group those together
  // But keep orders from different clicks separate (even if same table/waiter)
  const groupOrdersByTable = (orders: any[]) => {
    const groups: { [key: string]: any } = {};
    
    orders.forEach(order => {
      const orderTime = new Date(order.createdAt).getTime();
      // Group by table + waiter + exact timestamp
      const groupKey = `${order.tableId}_${order.createdBy}_${orderTime}`;
      
      if (!groups[groupKey]) {
        // First order in this group - initialize
        groups[groupKey] = {
          ...order,
          groupKey,
          originalOrders: [order],
          items: [...order.items],
          totalAmount: order.totalAmount,
          orderNumbers: [order.orderNumber],
        };
      } else {
        // Merge kitchen1 and kitchen2 orders from same click
        groups[groupKey].items.push(...order.items);
        groups[groupKey].totalAmount += order.totalAmount;
        groups[groupKey].orderNumbers.push(order.orderNumber);
        groups[groupKey].originalOrders.push(order);
      }
    });
    
    return Object.values(groups);
  };

  const groupedOrders = groupOrdersByTable(displayedOrders);

  console.log('🔥🔥🔥 [CASHIER PAGE] RENDERING:');
  console.log('   - Total cashierOrders:', cashierOrders.length);
  console.log('   - Pending orders:', pendingOrders.length);
  console.log('   - Completed orders (paid):', completedOrders.length);
  console.log('   - Current filterTab:', filterTab);
  console.log('   - Displayed orders:', displayedOrders.length);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-orange-50/30 to-gray-50 pb-24">
      <div className="w-full px-4 py-2 sm:py-4 lg:px-8">{/* HEADER - Professional with Centered Title */}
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
                  Cashier Dashboard
                </h1>
                <p className="text-xs text-gray-600 font-medium lg:text-sm">ELOPIA Coffee - Payment Processing</p>
              </div>
              {/* Icon - Right */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* 🔥🔥🔥 NEW: DELETE ALL PENDING ORDERS - PROFESSIONAL & AGGRESSIVE */}
                {isAdmin && pendingOrders.length > 0 && (
                  <button
                    onClick={async () => {
                      const confirmMessage = `⚠️ DELETE ALL PENDING ORDERS?\n\n` +
                        `This will PERMANENTLY delete ${pendingOrders.length} pending order(s) from:\n` +
                        `✓ Cashier Dashboard\n` +
                        `✓ Kitchen Display\n` +
                        `✓ Waiter System\n` +
                        `✓ Database\n\n` +
                        `Total Value: ${pendingOrders.reduce((sum, o) => sum + o.totalAmount, 0).toFixed(2)} ብር\n\n` +
                        `⚠️ THIS CANNOT BE UNDONE!\n\n` +
                        `Type YES to confirm:`;
                      
                      const userInput = prompt(confirmMessage);
                      
                      if (userInput === 'YES') {
                        try {
                          console.log('🔥🔥🔥 [CASHIER] DELETING ALL PENDING ORDERS:', pendingOrders.length);
                          
                          let successCount = 0;
                          let failCount = 0;
                          
                          for (const order of pendingOrders) {
                            try {
                              console.log(`🗑️ Deleting order ${order.orderNumber}...`);
                              await deleteOrder(order.id || order._id);
                              successCount++;
                            } catch (err) {
                              console.error(`❌ Failed to delete order ${order.orderNumber}:`, err);
                              failCount++;
                            }
                          }
                          
                          console.log(`✅ Deletion complete: ${successCount} succeeded, ${failCount} failed`);
                          
                          if (successCount > 0) {
                            alert(`✅ Successfully deleted ${successCount} pending order(s)!\n\n` +
                                  `All pending orders have been removed from Cashier, Kitchen, and Waiter systems.` +
                                  (failCount > 0 ? `\n\n⚠️ ${failCount} order(s) failed to delete.` : ''));
                            // 🚀 INSTANT REFRESH: Use context refresh instead of full page reload
                            await fetchFreshOrders();
                          } else {
                            alert(`❌ Failed to delete orders. Please try again.`);
                          }
                        } catch (error) {
                          console.error('❌ [CASHIER] Error during bulk delete:', error);
                          alert('❌ Error: ' + (error as any).message);
                        }
                      } else if (userInput !== null) {
                        alert('❌ Deletion cancelled. You must type YES to confirm.');
                      }
                    }}
                    className="px-3 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-lg font-black text-xs transition-all shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95 flex items-center gap-1.5 border-2 border-red-800"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <span className="hidden sm:inline">Delete All Pending ({pendingOrders.length})</span>
                    <span className="sm:hidden">Delete All</span>
                  </button>
                )}
                
                {/* DELETE ALL CASHIER ORDERS - ULTRA AGGRESSIVE - Admin Only */}
                {/* 🔥🔥🔥 DELETE ALL BUTTON - COMPLETELY DISABLED FOR SAFETY
                     This button was causing accidental mass deletions.
                     Use individual order delete buttons instead.
                     If you absolutely need to delete all orders, do it from database admin panel.
                */}
                {false && isAdmin && cashierOrders.length > 0 && (
                  <button
                    disabled
                    className="px-3 py-2 bg-gray-400 text-white rounded-lg font-black text-xs opacity-50 cursor-not-allowed flex items-center gap-1.5"
                  >
                    <span className="hidden sm:inline">🚫 DELETE ALL DISABLED</span>
                    <span className="sm:hidden">🚫 DISABLED</span>
                  </button>
                )}
                
                <div className="p-2.5 bg-gradient-to-br from-orange-600 to-orange-700 rounded-xl lg:p-3 shadow-lg">
                  <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                    <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* KPI CARDS - 🔥🔥 ULTRA COMPACT - Very Small */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-3 lg:gap-3 lg:mb-4">
          {/* Pending Revenue */}
          <div className="bg-gradient-to-br from-white to-orange-50 rounded-lg p-2 border border-orange-200 shadow-sm hover:shadow-md transition-all duration-200 lg:p-3">
            <div className="flex items-center justify-between mb-1">
              <div className="p-1.5 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg shadow-sm lg:p-2">
                <svg className="w-3 h-3 lg:w-4 lg:h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs font-bold rounded lg:text-sm">
                {pendingOrders.length}
              </span>
            </div>
            <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-1">Pending</p>
            <p className="text-xl font-black text-gray-900 lg:text-2xl">{pendingRevenue.toFixed(0)}</p>
            <p className="text-xs text-gray-500 font-semibold">ብር awaiting</p>
          </div>

          {/* Completed Today */}
          <div className="bg-gradient-to-br from-white to-orange-50 rounded-lg p-2 border border-orange-200 shadow-sm hover:shadow-md transition-all duration-200 lg:p-3">
            <div className="flex items-center justify-between mb-1">
              <div className="p-1.5 bg-gradient-to-br from-orange-500 to-orange-500 rounded-lg shadow-sm lg:p-2">
                <svg className="w-3 h-3 lg:w-4 lg:h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs font-bold rounded lg:text-sm">
                {cashierOrders.length > 0 ? ((completedOrders.length / cashierOrders.length) * 100).toFixed(0) : 0}%
              </span>
            </div>
            <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-1">Completed</p>
            <p className="text-xl font-black text-gray-900 lg:text-2xl">{completedOrders.length}</p>
            <p className="text-xs text-gray-500 font-semibold">Orders paid</p>
          </div>

          {/* Total Revenue */}
          <div className="bg-gradient-to-br from-white to-orange-50 rounded-lg p-2 border border-orange-200 shadow-sm hover:shadow-md transition-all duration-200 lg:p-3">
            <div className="flex items-center justify-between mb-1">
              <div className="p-1.5 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-sm lg:p-2">
                <svg className="w-3 h-3 lg:w-4 lg:h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs font-bold rounded lg:text-sm">
                TODAY
              </span>
            </div>
            <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-1">Revenue</p>
            <p className="text-xl font-black text-gray-900 lg:text-2xl">{totalRevenue.toFixed(0)}</p>
            <p className="text-xs text-gray-500 font-semibold">ብር total</p>
          </div>

          {/* Average Transaction */}
          <div className="bg-gradient-to-br from-white to-orange-50 rounded-lg p-2 border border-orange-200 shadow-sm hover:shadow-md transition-all duration-200 lg:p-3">
            <div className="flex items-center justify-between mb-1">
              <div className="p-1.5 bg-gradient-to-br from-orange-500 to-orange-500 rounded-lg shadow-sm lg:p-2">
                <svg className="w-3 h-3 lg:w-4 lg:h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                </svg>
              </div>
              <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs font-bold rounded lg:text-sm">
                AVG
              </span>
            </div>
            <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-1">Average</p>
            <p className="text-xl font-black text-gray-900 lg:text-2xl">
              {completedOrders.length > 0 ? (totalRevenue / completedOrders.length).toFixed(0) : 0}
            </p>
            <p className="text-xs text-gray-500 font-semibold">ብር per order</p>
          </div>
        </div>

        {/* FILTER TABS - Professional Size */}
        <div className="flex gap-3 mb-6 border-b-2 border-gray-200 pb-0 overflow-x-auto lg:gap-4 lg:mb-8">
          <button
            onClick={() => setFilterTab('all')}
            className={clsx(
              'px-5 py-4 font-bold transition-all border-b-4 flex items-center gap-3 whitespace-nowrap text-base flex-shrink-0 lg:text-lg',
              filterTab === 'all'
                ? 'text-gray-900 border-gray-900 bg-gray-50'
                : 'text-gray-600 border-transparent hover:text-gray-900'
            )}
          >
            <svg className="w-5 h-5 lg:w-6 lg:h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 6a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2zm0 6a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2z" clipRule="evenodd" />
            </svg>
            All ({cashierOrders.length})
          </button>

          <button
            onClick={() => setFilterTab('pending')}
            className={clsx(
              'px-5 py-4 font-bold transition-all border-b-4 flex items-center gap-3 whitespace-nowrap text-base flex-shrink-0 lg:text-lg',
              filterTab === 'pending'
                ? 'text-orange-600 border-orange-600 bg-orange-50'
                : 'text-gray-600 border-transparent hover:text-orange-600'
            )}
          >
            <svg className="w-5 h-5 lg:w-6 lg:h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            Pending ({pendingOrders.length})
          </button>

          <button
            onClick={() => setFilterTab('completed')}
            className={clsx(
              'px-5 py-4 font-bold transition-all border-b-4 flex items-center gap-3 whitespace-nowrap text-base flex-shrink-0 lg:text-lg',
              filterTab === 'completed'
                ? 'text-orange-600 border-orange-600 bg-orange-50'
                : 'text-gray-600 border-transparent hover:text-orange-600'
            )}
          >
            <svg className="w-5 h-5 lg:w-6 lg:h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            Completed ({completedOrders.length})
          </button>
        </div>

        {/* ORDERS - Mobile Cards & Desktop Table */}
        {displayedOrders.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-16 text-center lg:p-20">
            <p className="text-gray-600 font-bold text-xl lg:text-2xl">No orders found</p>
            <p className="text-gray-500 text-base mt-2 lg:text-lg">Orders will appear here</p>
          </div>
        ) : (
          <>
            {/* MOBILE CARDS - Hidden on Desktop */}
            <div className="space-y-4 lg:hidden">
              {groupedOrders.map((group) => (
                <div
                  key={group.id}
                  className="bg-white rounded-xl border-2 border-gray-200 shadow-sm overflow-hidden"
                >
                  {/* Card Header */}
                  <div className="bg-gradient-to-r from-orange-50 to-orange-50 px-4 py-3 border-b-2 border-gray-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-bold text-gray-900">
                        {group.orderNumbers.map((num, i) => (
                          <span key={i}>#{num}{i < group.orderNumbers.length - 1 ? ', ' : ''}</span>
                        ))}
                      </span>
                      <span className="px-3 py-1 rounded-lg bg-orange-600 text-white font-bold text-sm">
                        Table {getTableNumber(group.tableId)}
                      </span>
                    </div>
                    {/* 🔥 Ethiopian Date/Time Display */}
                    <div className="flex-shrink-0">
                      <OrderDateTime timestamp={group.createdAt} variant="compact" />
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-4">
                    {/* Waiter Info */}
                    <div className="flex items-center gap-2 bg-orange-50 rounded-lg px-3 py-2 border border-orange-200">
                      <svg className="w-4 h-4 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm font-semibold text-gray-700">
                        Waiter: <span className="text-orange-700">{getWaiterName(group.createdBy, group.createdByName)}</span>
                      </span>
                    </div>
                    {/* Items List */}
                    <div>
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">All Items</p>
                      <div className="space-y-2">
                        {group.items.map((item, itemIdx) => (
                          <div key={itemIdx} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2">
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-orange-600 text-white text-xs font-bold flex-shrink-0">
                              {item.quantity}×
                            </span>
                            <span className="text-sm font-semibold text-gray-900 flex-1">
                              {item.name}
                            </span>
                            <span className="text-sm font-black text-orange-600">
                              {(item.price * item.quantity).toFixed(0)} ብር
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Amount & Status */}
                    <div className="flex items-center justify-between pt-3 border-t-2 border-gray-200">
                      <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Total Amount</p>
                        <p className="text-2xl font-black text-gray-900">
                          {group.totalAmount.toFixed(0)} <span className="text-lg">ብር</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Status</p>
                        <div className="flex flex-col gap-1.5">
                          {/* Kitchen Status - Shows food preparation state */}
                          <span
                            className={clsx(
                              'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold',
                              (group.status === 'completed' || group.status === 'paid') ? 'bg-orange-100 text-orange-700 border border-orange-300' :
                              group.status === 'ready' ? 'bg-blue-100 text-blue-700 border border-blue-300' :
                              group.status === 'preparing' ? 'bg-yellow-100 text-yellow-700 border border-yellow-300' :
                              'bg-gray-100 text-gray-700 border border-gray-300'
                            )}
                          >
                            {(group.status === 'completed' || group.status === 'paid') ? (
                              <>
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
                                </svg>
                                Served
                              </>
                            ) : group.status === 'ready' ? (
                              <>
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                                </svg>
                                Ready
                              </>
                            ) : group.status === 'preparing' ? (
                              <>
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/>
                                  <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/>
                                </svg>
                                Preparing
                              </>
                            ) : (
                              <>
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"/>
                                </svg>
                                Pending
                              </>
                            )}
                          </span>
                          
                          {/* Payment Status - Uses separate paymentStatus field */}
                          <span
                            className={clsx(
                              'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold',
                              group.paymentStatus === 'paid' ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-red-100 text-red-700 border border-red-300'
                            )}
                          >
                            {group.paymentStatus === 'paid' ? (
                              <>
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z"/>
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd"/>
                                </svg>
                                Paid
                              </>
                            ) : (
                              <>
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"/>
                                </svg>
                                Unpaid
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      {/* 🔥 ADMIN ONLY: Delete Button - Mobile */}
                      {isAdmin && (
                        <button
                          onClick={() => {
                            console.log('[CASHIER] 🔥 Admin initiated delete for group (mobile):', group.orderNumbers);
                            setDeleteConfirmModal({ isOpen: true, order: group });
                            setAdminPassword(''); // Reset password input
                          }}
                          className="px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-base transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                          title="Admin Only: Delete Order"
                        >
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      )}
                      
                      {/* Mark Paid Button - Check paymentStatus field */}
                      {group.paymentStatus !== 'paid' && (
                        <button
                          onClick={() => {
                            // AGGRESSIVE FIX: Use getWaiterName helper function
                            const waiterName = getWaiterName(group.createdBy, group.createdByName);
                            
                            console.log('🔍🔍🔍 [Cashier] Setting payment data:', {
                              orderId: group.id || group._id,
                              createdBy: group.createdBy,
                              waiterName: waiterName,
                              waiterId: group.createdBy,
                              usersLoaded: users.length,
                              allUsers: users.map(u => ({ id: u._id || u.id, name: `${u.firstName} ${u.lastName}` }))
                            });
                            
                            setPaymentData({
                              orderId: group.id || group._id || '',  // ← FIX: Fallback to _id if id is undefined
                              amount: group.totalAmount,
                              selectedBank: '',
                              transactionId: '',
                              paymentReason: '',
                              vatRate: savedVatRate, // 🔥 Use saved VAT rate
                              waiterName: waiterName,
                              waiterId: group.createdBy,
                            } as any);
                            setShowBankDropdown(false);
                            setBillType('with-bill'); // 🔥 Reset to default
                            setPaymentModal(true);
                          }}
                          className={`${isAdmin ? 'flex-1' : 'w-full'} px-4 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-base transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2`}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                          </svg>
                          Mark as Paid
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP TABLE - Hidden on Mobile */}
            <div className="hidden lg:block bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-8 py-5 border-b-2 border-gray-200">
                <h2 className="text-xl font-bold text-gray-900">Orders</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-gray-200 bg-gray-50">
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-700 uppercase">ID</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-700 uppercase">Table</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-700 uppercase">Waiter</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-700 uppercase">Items</th>
                      <th className="px-6 py-4 text-right text-base font-bold text-gray-700 uppercase">Amount</th>
                      <th className="px-6 py-4 text-center text-base font-bold text-gray-700 uppercase">Status</th>
                      <th className="px-6 py-4 text-center text-base font-bold text-gray-700 uppercase">Time</th>
                      <th className="px-6 py-4 text-right text-base font-bold text-gray-700 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupedOrders.map((group, idx) => (
                      <tr
                        key={group.id}
                        className={`border-b border-gray-100 transition-colors hover:bg-orange-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                      >
                        <td className="px-6 py-6">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-900 text-lg">
                              {group.orderNumbers.map((num, i) => (
                                <span key={i}>#{num}{i < group.orderNumbers.length - 1 ? ', ' : ''}</span>
                              ))}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-6">
                          <span className="inline-flex px-3 py-2 rounded-lg bg-orange-100 text-orange-700 font-bold text-base">
                            Table {getTableNumber(group.tableId)}
                          </span>
                        </td>
                        <td className="px-6 py-6">
                          <div className="flex items-center gap-2">
                            <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                            </svg>
                            <span className="text-base font-semibold text-gray-900">
                              {getWaiterName(group.createdBy, group.createdByName)}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-6">
                          <div className="space-y-1">
                            {group.items.map((item, itemIdx) => (
                              <div key={itemIdx} className="flex items-center gap-2">
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">
                                  {item.quantity}×
                                </span>
                                <span className="text-base font-semibold text-gray-900 flex-1">
                                  {item.name}
                                </span>
                                <span className="text-sm font-black text-orange-600">
                                  {(item.price * item.quantity).toFixed(0)} ብር
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-6 text-right">
                          <span className="text-2xl font-black text-gray-900">
                            {group.totalAmount.toFixed(0)} ብር
                          </span>
                        </td>
                        <td className="px-6 py-6 text-center">
                          <div className="flex flex-col gap-2 items-center">
                            {/* Kitchen Status - Shows food preparation state */}
                            <span
                              className={clsx(
                                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold',
                                (group.status === 'completed' || group.status === 'paid') ? 'bg-orange-100 text-orange-700 border border-orange-300' :
                                group.status === 'ready' ? 'bg-blue-100 text-blue-700 border border-blue-300' :
                                group.status === 'preparing' ? 'bg-yellow-100 text-yellow-700 border border-yellow-300' :
                                'bg-gray-100 text-gray-700 border border-gray-300'
                              )}
                            >
                              {(group.status === 'completed' || group.status === 'paid') ? (
                                <>
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
                                  </svg>
                                  Served
                                </>
                              ) : group.status === 'ready' ? (
                                <>
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                                  </svg>
                                  Ready
                                </>
                              ) : group.status === 'preparing' ? (
                                <>
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/>
                                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/>
                                  </svg>
                                  Preparing
                                </>
                              ) : (
                                <>
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"/>
                                  </svg>
                                  Pending
                                </>
                              )}
                            </span>
                            
                            {/* Payment Status - Uses separate paymentStatus field */}
                            <span
                              className={clsx(
                                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold',
                                group.paymentStatus === 'paid' ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-red-100 text-red-700 border border-red-300'
                              )}
                            >
                              {group.paymentStatus === 'paid' ? (
                                <>
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z"/>
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd"/>
                                  </svg>
                                  Paid
                                </>
                              ) : (
                                <>
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"/>
                                  </svg>
                                  Unpaid
                                </>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-6 text-center">
                          {/* 🔥 Ethiopian Date/Time Display */}
                          <OrderDateTime timestamp={group.createdAt} variant="compact" />
                        </td>
                        <td className="px-6 py-6 text-right">
                          <div className="flex items-center justify-end gap-3">
                            {/* 🔥 ADMIN ONLY: Delete Button */}
                            {isAdmin && (
                              <button
                                onClick={() => {
                                  console.log('[CASHIER] 🔥 Admin initiated delete for group:', group.orderNumbers);
                                  setDeleteConfirmModal({ isOpen: true, order: group });
                                  setAdminPassword(''); // Reset password input
                                }}
                                className="px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-base transition-all shadow-md hover:shadow-lg flex items-center gap-2"
                                title="Admin Only: Delete Order"
                              >
                                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                                Delete
                              </button>
                            )}
                            
                            {/* Mark Paid Button - Check paymentStatus field */}
                            {group.paymentStatus !== 'paid' && (
                              <button
                                onClick={() => {
                                  // AGGRESSIVE FIX: Use getWaiterName helper function
                                  const waiterName = getWaiterName(group.createdBy, group.createdByName);
                                  
                                  console.log('🔍 [Cashier Desktop] Setting payment data:', {
                                    orderId: group.id || group._id,
                                    createdBy: group.createdBy,
                                    waiterName: waiterName,
                                    usersLoaded: users.length
                                  });
                                  
                                  setPaymentData({
                                    orderId: group.id || group._id || '',  // ← FIX: Fallback to _id if id is undefined
                                    amount: group.totalAmount,
                                    selectedBank: '',
                                    transactionId: '',
                                    paymentReason: '',
                                    vatRate: savedVatRate, // 🔥 Use saved VAT rate
                                    waiterName: waiterName,
                                    waiterId: group.createdBy,
                                  } as any);
                                  setShowBankDropdown(false);
                                  setBillType('with-bill'); // 🔥 Reset to default
                                  setPaymentModal(true);
                                }}
                                className="px-5 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-base transition-all shadow-md hover:shadow-lg"
                              >
                                Mark Paid
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* 🔥 PROFESSIONAL COMPACT PAYMENT MODAL */}
        {paymentModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
              {/* Minimal Header */}
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-4 flex items-center justify-between">
                <h2 className="text-xl font-bold text-white">Complete Payment</h2>
                <button
                  onClick={() => {
                    setPaymentModal(false);
                    setBillType('with-bill');
                  }}
                  className="text-white/80 hover:text-white hover:bg-white/20 rounded-full p-1.5 transition-all"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>

              {/* Compact Content */}
              <div className="p-6 space-y-5">
                {/* Compact Amount Display */}
                <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl px-5 py-3.5 border-2 border-orange-200">
                  <p className="text-orange-600 text-xs font-bold uppercase tracking-wide mb-1">Amount Due</p>
                  <p className="text-3xl font-black text-orange-600">
                    {paymentData.amount.toFixed(0)} <span className="text-lg font-bold">ብር</span>
                  </p>
                </div>

                {/* Payment Method */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Payment Method</label>
                  <div className="relative">
                    <button
                      onClick={() => setShowBankDropdown(!showBankDropdown)}
                      className={clsx(
                        'w-full px-4 py-2.5 rounded-lg border-2 text-left font-semibold transition-all flex items-center justify-between text-sm',
                        paymentData.selectedBank
                          ? 'border-orange-300 bg-orange-50 text-orange-900'
                          : 'border-gray-200 bg-white hover:border-orange-200'
                      )}
                    >
                      {selectedBankInfo ? (
                        <span className="flex items-center gap-2">
                          {getBankIcon(selectedBankInfo.type)}
                          <span>{selectedBankInfo.name}</span>
                        </span>
                      ) : (
                        <span className="text-gray-400">Select payment method...</span>
                      )}
                      <svg
                        className={clsx('w-4 h-4 text-gray-400 transition-transform', showBankDropdown && 'rotate-180')}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>

                    {/* Dropdown */}
                    {showBankDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-white border-2 border-gray-200 rounded-xl shadow-xl z-50 max-h-64 overflow-y-auto">
                        {/* Cash Payment */}
                        <div className="p-3 border-b border-gray-100">
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2 px-2">Cash</p>
                          {BANK_CATEGORIES.cash.map((bank) => (
                            <button
                              key={bank.id}
                              onClick={() => {
                                setPaymentData({ ...paymentData, selectedBank: bank.id });
                                setShowBankDropdown(false);
                              }}
                              className={clsx(
                                'w-full px-3 py-2 rounded-lg text-left text-sm font-semibold transition-all flex items-center gap-2',
                                paymentData.selectedBank === bank.id
                                  ? 'bg-orange-100 text-orange-700'
                                  : 'hover:bg-gray-50 text-gray-700'
                              )}
                            >
                              {getBankIcon(bank.type)}
                              <span>{bank.name}</span>
                            </button>
                          ))}
                        </div>

                        {/* Commercial Banks */}
                        <div className="p-3 border-b border-gray-100">
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2 px-2">Banks</p>
                          {BANK_CATEGORIES.commercial.map((bank) => (
                            <button
                              key={bank.id}
                              onClick={() => {
                                setPaymentData({ ...paymentData, selectedBank: bank.id });
                                setShowBankDropdown(false);
                              }}
                              className={clsx(
                                'w-full px-3 py-2 rounded-lg text-left text-sm font-semibold transition-all flex items-center gap-2',
                                paymentData.selectedBank === bank.id
                                  ? 'bg-orange-100 text-orange-700'
                                  : 'hover:bg-gray-50 text-gray-700'
                              )}
                            >
                              {getBankIcon(bank.type)}
                              <span>{bank.name}</span>
                            </button>
                          ))}
                        </div>

                        {/* Mobile Wallets */}
                        <div className="p-3">
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2 px-2">Mobile</p>
                          {BANK_CATEGORIES.mobile.map((bank) => (
                            <button
                              key={bank.id}
                              onClick={() => {
                                setPaymentData({ ...paymentData, selectedBank: bank.id });
                                setShowBankDropdown(false);
                              }}
                              className={clsx(
                                'w-full px-3 py-2 rounded-lg text-left text-sm font-semibold transition-all flex items-center gap-2',
                                paymentData.selectedBank === bank.id
                                  ? 'bg-orange-100 text-orange-700'
                                  : 'hover:bg-gray-50 text-gray-700'
                              )}
                            >
                              {getBankIcon(bank.type)}
                              <span>{bank.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 🔥 MINIMALIST BILL TYPE - Compact Toggle */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Bill Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {/* With Bill */}
                    <button
                      type="button"
                      onClick={() => setBillType('with-bill')}
                      className={clsx(
                        'relative px-4 py-2.5 rounded-lg font-bold text-sm transition-all border-2 flex items-center justify-center gap-2',
                        billType === 'with-bill'
                          ? 'bg-orange-500 border-orange-500 text-white shadow-md'
                          : 'bg-white border-gray-200 text-gray-600 hover:border-orange-300'
                      )}
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                      </svg>
                      <div className="text-left">
                        <div className="leading-none">With Bill</div>
                        <div className={clsx('text-xs leading-none mt-0.5', billType === 'with-bill' ? 'text-white/80' : 'text-gray-400')}>
                          VAT {paymentData.vatRate}%
                        </div>
                      </div>
                      {billType === 'with-bill' && (
                        <svg className="absolute -top-1 -right-1 w-4 h-4 text-orange-600 bg-white rounded-full" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                      )}
                    </button>

                    {/* Without Bill */}
                    <button
                      type="button"
                      onClick={() => setBillType('without-bill')}
                      className={clsx(
                        'relative px-4 py-2.5 rounded-lg font-bold text-sm transition-all border-2 flex items-center justify-center gap-2',
                        billType === 'without-bill'
                          ? 'bg-green-500 border-green-500 text-white shadow-md'
                          : 'bg-white border-gray-200 text-gray-600 hover:border-green-300'
                      )}
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z"/>
                        <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9z" clipRule="evenodd" />
                      </svg>
                      <div className="text-left">
                        <div className="leading-none">Without Bill</div>
                        <div className={clsx('text-xs leading-none mt-0.5', billType === 'without-bill' ? 'text-white/80' : 'text-gray-400')}>
                          VAT 0%
                        </div>
                      </div>
                      {billType === 'without-bill' && (
                        <svg className="absolute -top-1 -right-1 w-4 h-4 text-green-600 bg-white rounded-full" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* VAT Rate - Compact, only with bill */}
                {billType === 'with-bill' && (
                  <div className="bg-orange-50 rounded-lg px-4 py-3 border border-orange-100">
                    <label className="block text-xs font-bold text-orange-700 uppercase tracking-wide mb-2">VAT Rate</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={paymentData.vatRate}
                        onChange={(e) => updateVatRate(parseFloat(e.target.value) || 0)} // 🔥 Save to localStorage
                        className="flex-1 px-3 py-2 rounded-lg border-2 border-orange-200 bg-white font-semibold text-gray-900 text-sm transition-all focus:outline-none focus:border-orange-400"
                      />
                      <button
                        type="button"
                        onClick={() => updateVatRate(15)} // 🔥 Save 15% to localStorage
                        className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-bold text-sm transition-all shadow-sm"
                      >
                        15%
                      </button>
                      <button
                        type="button"
                        onClick={() => updateVatRate(0)} // 🔥 Save 0% to localStorage
                        className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-bold text-sm transition-all shadow-sm"
                      >
                        0%
                      </button>
                    </div>
                  </div>
                )}

                {/* Compact Summary */}
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl px-5 py-4 border-2 border-gray-200">
                  <div className="space-y-2.5">
                    {/* Before VAT */}
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Before VAT</span>
                      <span className="text-xl font-bold text-gray-900">{displaySubtotal.toFixed(2)} <span className="text-sm">ብር</span></span>
                    </div>
                    
                    <div className="border-t border-dashed border-gray-300"></div>
                    
                    {/* VAT Amount */}
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        VAT {billType === 'with-bill' ? `(${paymentData.vatRate}%)` : ''}
                      </span>
                      <span className={clsx(
                        'text-xl font-bold',
                        billType === 'without-bill' ? 'text-gray-400 line-through' : 'text-orange-600'
                      )}>
                        {vatAmount.toFixed(2)} <span className="text-sm">ብር</span>
                      </span>
                    </div>
                    
                    <div className="border-t-2 border-gray-300"></div>
                    
                    {/* Total */}
                    <div className="flex justify-between items-center pt-1">
                      <span className="text-sm font-bold text-gray-700 uppercase tracking-wide">Total</span>
                      <span className="text-3xl font-black text-orange-600">{totalWithVat.toFixed(2)} <span className="text-lg">ብር</span></span>
                    </div>
                  </div>

                  {/* Bill Status Badge */}
                  <div className={clsx(
                    'mt-3 px-3 py-1.5 rounded-lg text-center text-xs font-bold border',
                    billType === 'with-bill' 
                      ? 'bg-orange-50 text-orange-700 border-orange-200' 
                      : 'bg-green-50 text-green-700 border-green-200'
                  )}>
                    {billType === 'with-bill' ? '📄 Official Bill - VAT Applied' : '✨ No Bill - VAT Exempted'}
                  </div>
                </div>
              </div>

              {/* Compact Footer Buttons */}
              <div className="bg-gray-50 px-6 py-4 flex gap-3 border-t border-gray-200">
                <button
                  onClick={() => {
                    setPaymentModal(false);
                    setBillType('with-bill');
                  }}
                  className="flex-1 px-5 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-100 hover:border-gray-400 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    try {
                      console.log('🚀🚀🚀 [OPTIMIZED] FAST payment processing started');
                      const startTime = performance.now();
                      
                      // Get the full order/group object
                      const groupToProcess = groupedOrders.find(g => (g.id || g._id) === paymentData.orderId);
                      if (!groupToProcess) {
                        alert('❌ Error: Order not found');
                        return;
                      }
                      
                      console.log('🔥 [FAST] Group details:', groupToProcess);
                      
                      // 🚀🚀🚀 AGGRESSIVE OPTIMIZATION: Parallel updates instead of sequential
                      // OLD WAY (SLOW): await updateOrderStatus() one by one
                      // NEW WAY (FAST): Promise.all() - update ALL at once!
                      
                      if (groupToProcess.originalOrders && groupToProcess.originalOrders.length > 1) {
                        console.log('🚀 [FAST] Marking', groupToProcess.originalOrders.length, 'orders as paid IN PARALLEL');
                        
                        // ⚡ PARALLEL UPDATE - Mark orders as PAID (using paymentStatus field)
                        await Promise.all(
                          groupToProcess.originalOrders.map(originalOrder => 
                            updateOrderPaymentStatus(originalOrder.id || originalOrder._id, 'paid')
                              .then(() => console.log('✅ [FAST] Marked order', originalOrder.orderNumber, 'as PAID'))
                              .catch(err => console.error('❌ [FAST] Failed to mark', originalOrder.orderNumber, err))
                          )
                        );
                      } else {
                        // Single order - Mark as PAID (using paymentStatus field)
                        await updateOrderPaymentStatus(paymentData.orderId, 'paid');
                        console.log('✅ [FAST] Order marked as PAID');
                      }
                      
                      const finalAmount = paymentData.amount;
                      const transactionId = `txn-${paymentData.orderId}`;
                      const orderNumbers = groupToProcess.orderNumbers?.join(', ') || paymentData.orderId.slice(0, 8).toUpperCase();
                      
                      console.log('🔥🔥🔥 [TRANSACTION] Creating transaction with waiter info:', {
                        waiterName: paymentData.waiterName,
                        waiterId: paymentData.waiterId,
                        orderId: paymentData.orderId,
                        createdBy: groupToProcess.createdBy
                      });
                      
                      // Add transaction (single operation)
                      await addTransaction({
                        id: transactionId,
                        type: 'income',
                        category: 'Food Sales',
                        description: `Orders #${orderNumbers} - Table Payment ${billType === 'without-bill' ? '(No Bill)' : '(With Bill)'}`,
                        amount: finalAmount,
                        amountBeforeVat: finalAmount,
                        vatRate: billType === 'without-bill' ? 0 : paymentData.vatRate,
                        vatAmount: 0,
                        status: 'completed',
                        orderId: paymentData.orderId,
                        bankName: selectedBankInfo?.name || 'Cash',
                        transactionRef: billType === 'without-bill' ? 'NO-BILL' : (paymentData.transactionId || 'CASH'),
                        waiterName: paymentData.waiterName,
                        waiterId: paymentData.waiterId,
                      });
                      
                      const endTime = performance.now();
                      console.log(`✅ [FAST] Payment completed in ${(endTime - startTime).toFixed(0)}ms`);

                      // 🔥🔥🔥 SILENT AUTO-CLOSE: Close modal immediately without alert
                      console.log('🔥 [AUTO-CLOSE] Closing payment modal silently...');
                      setPaymentModal(false);
                      setBillType('with-bill');
                      setPaymentData({
                        orderId: '',
                        amount: 0,
                        selectedBank: '',
                        transactionId: '',
                        paymentReason: '',
                        vatRate: savedVatRate,
                      });
                      
                      // 🎉 SILENT SUCCESS - No popup, just console log
                      console.log(`✅ Payment processed successfully! Order #${orderNumbers} - ${finalAmount.toFixed(2)} ብር via ${selectedBankInfo?.name || 'Cash'}`);
                    } catch (error) {
                      console.error('❌ [FAST] Error processing payment:', error);
                      
                      // ⚠️ ON ERROR: Show error but keep modal open for retry
                      alert(`❌ Payment failed: ${(error as any).message || 'Unknown error'}. Please try again.`);
                      
                      // DON'T close modal on error - let user retry
                      console.log('⚠️ Payment failed, modal stays open for retry');
                    }
                  }}
                  disabled={!paymentData.selectedBank}
                  className={clsx(
                    'flex-1 px-5 py-3 rounded-xl font-bold text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2',
                    paymentData.selectedBank
                      ? 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  )}
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Process Payment
                </button>
              </div>
            </div>
          </div>
        )}
        {/* 🔥 PROFESSIONAL ADMIN DELETE CONFIRMATION MODAL */}
        {deleteConfirmModal.isOpen && deleteConfirmModal.order && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
              
              {/* Simple Header */}
              <div className="px-6 py-5 border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Admin Authentication Required</h3>
                    <p className="text-sm text-gray-500">Verify your password to delete order</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setDeleteConfirmModal({ isOpen: false, order: null });
                    setAdminPassword('');
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div className="px-6 py-5 space-y-5">
                
                {/* Warning Badge */}
                <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-red-900">Permanent Deletion</p>
                    <p className="text-xs text-red-700 mt-1">
                      You are about to permanently delete Order <strong>#{Array.isArray(deleteConfirmModal.order.orderNumbers) ? deleteConfirmModal.order.orderNumbers.join(", ") : deleteConfirmModal.order.orderNumber}</strong>
                    </p>
                    <p className="text-xs text-red-600 mt-1">
                      This order will be removed from Cashier, Finance, and all records. This action cannot be undone.
                    </p>
                  </div>
                </div>

                {/* Order Details - Clean & Simple */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Order Details</p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-500 text-xs">Order Number</p>
                      <p className="font-semibold text-gray-900">#{Array.isArray(deleteConfirmModal.order.orderNumbers) ? deleteConfirmModal.order.orderNumbers.join(", ") : deleteConfirmModal.order.orderNumber}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">Table</p>
                      <p className="font-semibold text-gray-900">{getTableNumber(deleteConfirmModal.order.tableId)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">Amount</p>
                      <p className="font-semibold text-gray-900">{deleteConfirmModal.order.totalAmount.toFixed(0)} ብር</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">Items</p>
                      <p className="font-semibold text-gray-900">{deleteConfirmModal.order.items.length} items</p>
                    </div>
                  </div>
                </div>

                {/* Password Input - Professional */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Enter Your Admin Password
                  </label>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && adminPassword.trim()) {
                        document.getElementById('confirm-delete-btn')?.click();
                      }
                    }}
                    placeholder="Enter admin password..."
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none text-sm transition-all"
                    autoFocus
                  />
                  <p className="text-xs text-gray-500 mt-1.5">
                    Enter your current admin account password to confirm deletion
                  </p>
                </div>
              </div>

              {/* Footer - Clean Buttons */}
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex gap-3">
                <button
                  onClick={() => {
                    setDeleteConfirmModal({ isOpen: false, order: null });
                    setAdminPassword('');
                  }}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-semibold text-sm hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  id="confirm-delete-btn"
                  onClick={async () => {
                    if (!adminPassword.trim()) {
                      alert('⚠️ Please enter your admin password!');
                      return;
                    }

                    console.log('[CASHIER] 🔒 Verifying admin password...');
                    
                    try {
                      const apiUrl = window.location.hostname === 'localhost' 
                        ? 'http://localhost:3001'
                        : 'https://elopiacoffe.onrender.com';
                      
                      const verifyResponse = await fetch(`${apiUrl}/api/auth/verify-password`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          username: user?.username,
                          password: adminPassword,
                        }),
                      });

                      const verifyData = await verifyResponse.json();

                      if (!verifyResponse.ok || !verifyData.success) {
                        console.error('[CASHIER] ❌ Password verification failed');
                        alert('❌ Incorrect password! Access denied.');
                        setAdminPassword('');
                        return;
                      }

                      console.log('[CASHIER] ✅ Password verified! Proceeding with deletion...');
                      
                      const orderToDelete = deleteConfirmModal.order;
                      
                      // 🔥 GROUPED ORDERS: Delete ALL original orders in the group
                      if (orderToDelete.originalOrders && orderToDelete.originalOrders.length > 1) {
                        console.log('[CASHIER] 🔥 Deleting', orderToDelete.originalOrders.length, 'orders in group');
                        
                        for (const originalOrder of orderToDelete.originalOrders) {
                          const orderId = originalOrder.id || originalOrder._id;
                          
                          // Delete associated transaction
                          const associatedTransaction = transactions.find(t => t.orderId === orderId);
                          if (associatedTransaction) {
                            console.log('[CASHIER] 🔥 Found transaction for order', originalOrder.orderNumber, ':', associatedTransaction.id);
                            await deleteTransaction(associatedTransaction.id);
                            console.log('[CASHIER] ✅ Transaction deleted from Finance');
                          }
                          
                          // Delete the order
                          await deleteOrder(orderId);
                          console.log('[CASHIER] ✅ Order', originalOrder.orderNumber, 'deleted successfully');
                        }
                        
                        alert(`✅ Deleted ${orderToDelete.originalOrders.length} orders and associated transactions!`);
                      } else {
                        // Single order
                        const orderId = orderToDelete.id || orderToDelete._id;
                        
                        // 🔥 AGGRESSIVE: Delete associated transaction from Finance first
                        console.log('[CASHIER] 🔥 Finding and deleting associated transaction...');
                        const associatedTransaction = transactions.find(t => t.orderId === orderId);
                        
                        if (associatedTransaction) {
                          console.log('[CASHIER] 🔥 Found transaction:', associatedTransaction.id);
                          await deleteTransaction(associatedTransaction.id);
                          console.log('[CASHIER] ✅ Transaction deleted from Finance');
                        } else {
                          console.log('[CASHIER] ⚠️ No associated transaction found for order:', orderId);
                        }
                        
                        // Now delete the order
                        await deleteOrder(orderId);
                        
                        console.log('[CASHIER] ✅ Order deleted successfully');
                        alert('✅ Order and associated transaction deleted successfully!');
                      }
                      
                      setDeleteConfirmModal({ isOpen: false, order: null });
                      setAdminPassword('');
                      
                    } catch (err: any) {
                      console.error('[CASHIER] ❌ Delete failed:', err);
                      alert('❌ Failed to delete order: ' + (err.message || 'Unknown error'));
                      setAdminPassword('');
                    }
                  }}
                  disabled={!adminPassword.trim()}
                  className={clsx(
                    'flex-1 px-4 py-2.5 rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-2',
                    adminPassword.trim()
                      ? 'bg-red-600 hover:bg-red-700 text-white shadow-sm'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  )}
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CashierPage;
