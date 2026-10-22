import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useLogoStore } from '../store/logoStore';

interface DashboardStats {
  // Finance
  totalIncome: number;
  totalVAT: number;
  totalExpense: number;
  profit: number;
  
  // Cashier
  cashierPending: number;
  
  // Waiter
  currentTableCalls: number;
  
  // Kitchen
  pendingOrders: number;
  preparingOrders: number;
  readyOrders: number;
  deliveredOrders: number;
  
  // Tables
  totalTables: number;
  availableTables: number;
  
  // Waiters
  waiters: Array<{ name: string; assignedTables: number }>;
  
  // Menu
  totalMenuItems: number;
  
  // Orders
  totalOrders: number;
  
  // Attendance
  totalStaff: number;
  present: number;
  late: number;
  absent: number;
  
  // Robot
  robotStatus: string;
  robotBattery?: number;
}

const DashboardPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const { logoImage } = useLogoStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        setLoading(true);
        
        // Fetch all data in parallel
        const [
          financeResponse,
          cashierResponse,
          waiterCallsResponse,
          kitchenResponse,
          tablesResponse,
          waitersResponse,
          menuResponse,
          ordersResponse,
          attendanceResponse,
          robotResponse
        ] = await Promise.allSettled([
          fetch(API_ENDPOINTS.financeSummary),
          fetch(API_ENDPOINTS.cashierPending),
          fetch(API_ENDPOINTS.waiterCalls),
          fetch(API_ENDPOINTS.kitchenOrders),
          fetch(API_ENDPOINTS.tables),
          fetch('http://localhost:3001/api/users?role=waiter'),
          fetch('http://localhost:3001/api/menu-items'),
          fetch('http://localhost:3001/api/orders'),
          fetch(API_ENDPOINTS.attendanceToday),
          fetch(API_ENDPOINTS.robots)
        ]);

        // Parse Finance Data
        let financeData = { totalIncome: 0, totalVAT: 0, totalExpense: 0, profit: 0 };
        if (financeResponse.status === 'fulfilled' && financeResponse.value.ok) {
          const data = await financeResponse.value.json();
          const transactions = data.data || [];
          const storedTransactions = JSON.parse(localStorage.getItem('finance-transactions') || '[]');
          const allTransactions = [...transactions, ...storedTransactions];
          
          financeData.totalIncome = allTransactions
            .filter((t: any) => t.type === 'income')
            .reduce((sum: number, t: any) => sum + (t.amountExclVAT || t.amount || 0), 0);
          
          financeData.totalVAT = allTransactions
            .filter((t: any) => t.type === 'income')
            .reduce((sum: number, t: any) => sum + (t.vatAmount || 0), 0);
          
          financeData.totalExpense = allTransactions
            .filter((t: any) => t.type === 'expense')
            .reduce((sum: number, t: any) => sum + (t.amount || 0), 0);
          
          financeData.profit = financeData.totalIncome - financeData.totalExpense;
        } else {
          // Fallback to localStorage
          const storedTransactions = JSON.parse(localStorage.getItem('finance-transactions') || '[]');
          financeData.totalIncome = storedTransactions
            .filter((t: any) => t.type === 'income')
            .reduce((sum: number, t: any) => sum + (t.amountExclVAT || t.amount || 0), 0);
          
          financeData.totalVAT = storedTransactions
            .filter((t: any) => t.type === 'income')
            .reduce((sum: number, t: any) => sum + (t.vatAmount || 0), 0);
          
          financeData.totalExpense = storedTransactions
            .filter((t: any) => t.type === 'expense')
            .reduce((sum: number, t: any) => sum + (t.amount || 0), 0);
          
          financeData.profit = financeData.totalIncome - financeData.totalExpense;
        }

        // Parse Cashier Data
        let cashierPending = 0;
        const pendingOrders = JSON.parse(localStorage.getItem('restaurant-orders') || '[]')
          .filter((o: any) => o.status === 'pending' || !o.paid);
        cashierPending = pendingOrders.reduce((sum: number, o: any) => sum + (o.total || 0), 0);

        // Parse Waiter Calls
        let currentTableCalls = 0;
        if (waiterCallsResponse.status === 'fulfilled' && waiterCallsResponse.value.ok) {
          const data = await waiterCallsResponse.value.json();
          const calls = data.data || [];
          currentTableCalls = calls.filter((c: any) => c.status === 'pending').length;
        }

        // Parse Kitchen Orders
        let kitchenData = { pendingOrders: 0, preparingOrders: 0, readyOrders: 0, deliveredOrders: 0 };
        const kitchenOrders = JSON.parse(localStorage.getItem('kitchen-orders') || '[]');
        const restaurantOrders = JSON.parse(localStorage.getItem('restaurant-orders') || '[]');
        
        kitchenData.pendingOrders = restaurantOrders.filter((o: any) => o.status === 'pending' || o.status === 'submitted').length;
        kitchenData.preparingOrders = kitchenOrders.filter((o: any) => o.status === 'preparing').length;
        kitchenData.readyOrders = kitchenOrders.filter((o: any) => o.status === 'ready').length;
        kitchenData.deliveredOrders = JSON.parse(localStorage.getItem('delivered-orders') || '[]').length;

        // Parse Tables
        let tableData = { totalTables: 0, availableTables: 0 };
        if (tablesResponse.status === 'fulfilled' && tablesResponse.value.ok) {
          const data = await tablesResponse.value.json();
          const tables = data.data || [];
          tableData.totalTables = tables.length;
          tableData.availableTables = tables.filter((t: any) => t.status === 'available').length;
        }

        // Parse Waiters and their assigned tables
        let waitersData: Array<{ name: string; assignedTables: number }> = [];
        if (waitersResponse.status === 'fulfilled' && waitersResponse.value.ok) {
          const data = await waitersResponse.value.json();
          const waiters = data.data || [];
          const assignments = JSON.parse(localStorage.getItem('waiter-table-assignments') || '{}');
          
          waitersData = waiters.map((w: any) => {
            const waiterId = w._id || w.id;
            const assignedTableIds = assignments[waiterId] || [];
            return {
              name: `${w.firstName} ${w.lastName}`,
              assignedTables: assignedTableIds.length
            };
          });
        }

        // Parse Menu Items
        let totalMenuItems = 0;
        const menuItems = JSON.parse(localStorage.getItem('menu-items') || '[]');
        totalMenuItems = menuItems.length;

        // Parse Total Orders
        let totalOrders = restaurantOrders.length + kitchenOrders.length;

        // Parse Attendance
        let attendanceData = { totalStaff: 0, present: 0, late: 0, absent: 0 };
        const todayAttendance = JSON.parse(localStorage.getItem('attendance') || '[]');
        const today = new Date().toISOString().split('T')[0];
        const todayRecords = todayAttendance.filter((a: any) => 
          new Date(a.date || a.timestamp).toISOString().split('T')[0] === today
        );
        
        if (waitersResponse.status === 'fulfilled' && waitersResponse.value.ok) {
          const data = await waitersResponse.value.json();
          attendanceData.totalStaff = (data.data || []).length;
        }
        
        attendanceData.present = todayRecords.filter((a: any) => a.status === 'present' || a.status === 'on-time').length;
        attendanceData.late = todayRecords.filter((a: any) => a.status === 'late').length;
        attendanceData.absent = attendanceData.totalStaff - attendanceData.present - attendanceData.late;

        // Parse Robot Status
        let robotStatus = 'Offline';
        let robotBattery = 0;
        const robots = JSON.parse(localStorage.getItem('robots') || '[]');
        if (robots.length > 0) {
          const activeRobot = robots[0];
          robotStatus = activeRobot.status || 'Idle';
          robotBattery = activeRobot.battery || 0;
        }

        setStats({
          ...financeData,
          cashierPending,
          currentTableCalls,
          ...kitchenData,
          ...tableData,
          waiters: waitersData,
          totalMenuItems,
          totalOrders,
          ...attendanceData,
          robotStatus,
          robotBattery
        });

      } catch (error) {
        console.error('Failed to fetch dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardStats();
    
    // Refresh every 5 seconds for real-time updates
    const interval = setInterval(fetchDashboardStats, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-50 to-white">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-semibold text-lg">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 pb-24">
      <div className="max-w-[1800px] mx-auto px-4 lg:px-6">
        {/* Header */}
        <div className="py-6 mb-6 border-b-2 border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              {logoImage && (
                <img
                  src={logoImage}
                  className="w-24 h-24 object-contain"
                  alt="Logo"
                />
              )}
              <div>
                <h1 className="text-4xl font-black text-gray-900">Real-Time Dashboard</h1>
                <p className="text-sm text-gray-600 mt-2">Welcome back, <span className="font-bold text-blue-600">{user?.firstName || 'Admin'}</span></p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-gray-900">
                {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
          </div>
        </div>

        {stats && (
          <>
            {/* Finance Section */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-2 h-8 bg-gradient-to-b from-green-500 to-emerald-600 rounded-full"></span>
                Financial Overview
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl p-6 border-2 border-gray-200 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-gray-600 uppercase">Income (excl. VAT)</p>
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20"><path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z"/><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-green-600">
                    {stats.totalIncome.toLocaleString()} Br
                  </p>
                </div>

                <div className="bg-white rounded-xl p-6 border-2 border-gray-200 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-gray-600 uppercase">Total VAT</p>
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-blue-600">
                    {stats.totalVAT.toLocaleString()} Br
                  </p>
                </div>

                <div className="bg-white rounded-xl p-6 border-2 border-gray-200 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-gray-600 uppercase">Expenses</p>
                    <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"/><path d="M3 13l2-2 4 4 4-4 4 4v2H3v-4z"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-red-600">
                    {stats.totalExpense.toLocaleString()} Br
                  </p>
                </div>

                <div className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl p-6 border-2 border-emerald-400 shadow-lg hover:shadow-xl transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-white uppercase">Net Profit</p>
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-white">
                    {stats.profit.toLocaleString()} Br
                  </p>
                </div>
              </div>
            </div>

            {/* Operations Section */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-2 h-8 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full"></span>
                Operations
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl p-6 border-2 border-yellow-200 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-gray-600 uppercase">Cashier Pending</p>
                    <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V8a2 2 0 00-2-2h-5L9 4H4zm7 5a1 1 0 10-2 0v1H8a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V9z" clipRule="evenodd"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-yellow-600">
                    {stats.cashierPending.toLocaleString()} Br
                  </p>
                </div>

                <div className="bg-white rounded-xl p-6 border-2 border-orange-200 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-gray-600 uppercase">Table Calls</p>
                    <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-orange-600">
                    {stats.currentTableCalls}
                  </p>
                </div>

                <div className="bg-white rounded-xl p-6 border-2 border-gray-200 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-gray-600 uppercase">Total Orders</p>
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-purple-600">
                    {stats.totalOrders}
                  </p>
                </div>

                <div className="bg-white rounded-xl p-6 border-2 border-gray-200 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-gray-600 uppercase">Menu Items</p>
                    <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-teal-600" fill="currentColor" viewBox="0 0 20 20"><path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-teal-600">
                    {stats.totalMenuItems}
                  </p>
                </div>
              </div>
            </div>

            {/* Kitchen Section */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-2 h-8 bg-gradient-to-b from-orange-500 to-red-600 rounded-full"></span>
                Kitchen Status
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl p-6 border-2 border-red-200 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-gray-600 uppercase">Pending</p>
                    <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-red-600">
                    {stats.pendingOrders}
                  </p>
                </div>

                <div className="bg-white rounded-xl p-6 border-2 border-yellow-200 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-gray-600 uppercase">Preparing</p>
                    <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-yellow-600">
                    {stats.preparingOrders}
                  </p>
                </div>

                <div className="bg-white rounded-xl p-6 border-2 border-green-200 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-gray-600 uppercase">Ready</p>
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-green-600">
                    {stats.readyOrders}
                  </p>
                </div>

                <div className="bg-white rounded-xl p-6 border-2 border-blue-200 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-gray-600 uppercase">Delivered</p>
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                    </div>
                  </div>
                  <p className="text-3xl font-black text-blue-600">
                    {stats.deliveredOrders}
                  </p>
                </div>
              </div>
            </div>

            {/* Tables & Waiters Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              {/* Tables */}
              <div className="bg-white rounded-xl p-6 border-2 border-gray-200 shadow-sm hover:shadow-md transition-all">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 20 20"><path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/></svg>
                  Table Management
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-semibold text-gray-700">Total Tables</span>
                    <span className="text-2xl font-black text-gray-900">{stats.totalTables}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <span className="text-sm font-semibold text-green-700">Available</span>
                    <span className="text-2xl font-black text-green-600">{stats.availableTables}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <span className="text-sm font-semibold text-red-700">Occupied</span>
                    <span className="text-2xl font-black text-red-600">{stats.totalTables - stats.availableTables}</span>
                  </div>
                </div>
              </div>

              {/* Attendance */}
              <div className="bg-white rounded-xl p-6 border-2 border-gray-200 shadow-sm hover:shadow-md transition-all">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 20 20"><path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"/></svg>
                  Staff Attendance
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-semibold text-gray-700">Total Staff</span>
                    <span className="text-2xl font-black text-gray-900">{stats.totalStaff}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <span className="text-sm font-semibold text-green-700">Present</span>
                    <span className="text-2xl font-black text-green-600">{stats.present}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                    <span className="text-sm font-semibold text-yellow-700">Late</span>
                    <span className="text-2xl font-black text-yellow-600">{stats.late}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <span className="text-sm font-semibold text-red-700">Absent</span>
                    <span className="text-2xl font-black text-red-600">{stats.absent}</span>
                  </div>
                </div>
              </div>

              {/* Robot Status */}
              <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-6 border-2 border-indigo-400 shadow-lg hover:shadow-xl transition-all">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd"/><path d="M2 13.692V16a2 2 0 002 2h12a2 2 0 002-2v-2.308A24.974 24.974 0 0110 15c-2.796 0-5.487-.46-8-1.308z"/></svg>
                  Robot Status
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-white/20 rounded-lg backdrop-blur-sm">
                    <span className="text-sm font-semibold text-white">Status</span>
                    <span className="text-xl font-black text-white">{stats.robotStatus}</span>
                  </div>
                  {stats.robotBattery !== undefined && (
                    <div className="p-4 bg-white/20 rounded-lg backdrop-blur-sm">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-white">Battery</span>
                        <span className="text-xl font-black text-white">{stats.robotBattery}%</span>
                      </div>
                      <div className="w-full h-3 bg-white/30 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all ${
                            stats.robotBattery > 60 ? 'bg-green-400' :
                            stats.robotBattery > 30 ? 'bg-yellow-400' : 'bg-red-400'
                          }`}
                          style={{ width: `${stats.robotBattery}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Waiters Section */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-2 h-8 bg-gradient-to-b from-blue-500 to-cyan-600 rounded-full"></span>
                Waiter Assignments
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {stats.waiters.length === 0 ? (
                  <div className="col-span-full bg-gray-50 rounded-xl p-8 text-center border-2 border-dashed border-gray-300">
                    <p className="text-gray-500 font-semibold">No waiters assigned yet</p>
                  </div>
                ) : (
                  stats.waiters.map((waiter, index) => (
                    <div 
                      key={index}
                      className="bg-white rounded-xl p-6 border-2 border-blue-200 shadow-sm hover:shadow-md hover:border-blue-400 transition-all"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-md">
                          {waiter.name.charAt(0)}
                        </div>
                        <div className="px-3 py-1 bg-blue-100 rounded-full">
                          <span className="text-sm font-bold text-blue-700">{waiter.assignedTables} Tables</span>
                        </div>
                      </div>
                      <p className="text-lg font-bold text-gray-900">{waiter.name}</p>
                      <p className="text-sm text-gray-600 mt-1">Waiter</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Auto-refresh indicator */}
            <div className="text-center mt-8">
              <p className="text-xs text-gray-500 flex items-center justify-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Auto-refreshing every 5 seconds
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
