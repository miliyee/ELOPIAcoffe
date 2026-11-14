import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useLogoStore } from '../store/logoStore';

// API Endpoints configuration
const API_ENDPOINTS = {
  financeSummary: 'http://localhost:3001/api/finance/summary',
  cashierPending: 'http://localhost:3001/api/cashier/pending',
  waiterCalls: 'http://localhost:3001/api/waiter-calls',
  kitchenOrders: 'http://localhost:3001/api/kitchen/orders',
  tables: 'http://localhost:3001/api/tables',
  attendanceToday: 'http://localhost:3001/api/attendance/today',
  robots: 'http://localhost:3001/api/robots'
};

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
          const storedTransactions = JSON.parse(null /* REMOVED: Use API only */ || '[]');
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
          const storedTransactions = JSON.parse(null /* REMOVED: Use API only */ || '[]');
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
        const pendingOrders = JSON.parse(null /* REMOVED: Use API only */ || '[]')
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
        const kitchenOrders = JSON.parse(null /* REMOVED: Use API only */ || '[]');
        const restaurantOrders = JSON.parse(null /* REMOVED: Use API only */ || '[]');
        
        kitchenData.pendingOrders = restaurantOrders.filter((o: any) => o.status === 'pending' || o.status === 'submitted').length;
        kitchenData.preparingOrders = kitchenOrders.filter((o: any) => o.status === 'preparing').length;
        kitchenData.readyOrders = kitchenOrders.filter((o: any) => o.status === 'ready').length;
        kitchenData.deliveredOrders = JSON.parse(null /* REMOVED: Use API only */ || '[]').length;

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
          const assignments = JSON.parse(null /* REMOVED: Use API only */ || '{}');
          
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
        const menuItems = JSON.parse(null /* REMOVED: Use API only */ || '[]');
        totalMenuItems = menuItems.length;

        // Parse Total Orders
        let totalOrders = restaurantOrders.length + kitchenOrders.length;

        // Parse Attendance
        let attendanceData = { totalStaff: 0, present: 0, late: 0, absent: 0 };
        const todayAttendance = JSON.parse(null /* REMOVED: Use API only */ || '[]');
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
        const robots = JSON.parse(null /* REMOVED: Use API only */ || '[]');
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
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="absolute inset-0 border-4 border-orange-200 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-t-orange-600 border-r-orange-600 rounded-full animate-spin"></div>
          </div>
          <p className="text-gray-700 font-bold text-xl tracking-tight">Loading Dashboard...</p>
          <p className="text-gray-500 text-sm mt-2">Please wait</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 pb-24">
      <div className="max-w-[1800px] mx-auto px-4 lg:px-8">
        {/* Header */}
        <div className="py-8 mb-8 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              {logoImage && (
                <div className="relative group">
                  <div className="absolute inset-0 bg-orange-500 rounded-2xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity duration-300"></div>
                  <img
                    src={logoImage}
                    className="relative w-24 h-24 object-contain drop-shadow-lg"
                    alt="Logo"
                  />
                </div>
              )}
              <div>
                <h1 className="text-4xl font-black text-gray-900 tracking-tight mb-1">Real-Time Dashboard</h1>
                <p className="text-sm text-gray-600 mt-1">
                  Welcome back, <span className="font-bold text-orange-600">{user?.firstName || 'Admin'}</span>
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 px-6 py-4">
                <p className="text-2xl font-black text-gray-900 tracking-tight">
                  {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </p>
                <p className="text-xs text-gray-600 mt-1 font-semibold">
                  {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                </p>
              </div>
            </div>
          </div>
        </div>

        {stats && (
          <>
            {/* Finance Section */}
            <div className="mb-10">
              <div className="relative mb-8 pb-4 border-b-2 border-gradient-to-r from-transparent via-orange-200 to-transparent">
                <h2 className="text-3xl font-black text-gray-900 mb-2 flex items-center gap-4">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl blur-xl opacity-30"></div>
                    <span className="relative block w-2 h-10 bg-gradient-to-b from-orange-500 via-orange-600 to-orange-700 rounded-full shadow-lg"></span>
                  </div>
                  <span className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent tracking-tight">Financial Overview</span>
                </h2>
                <p className="text-sm text-gray-500 font-semibold ml-16">Real-time financial metrics and performance</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Income Card - Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-orange-50/30 to-white border-2 border-orange-100 shadow-[0_8px_30px_rgb(251,146,60,0.12)] hover:shadow-[0_20px_60px_rgb(251,146,60,0.25)] transition-all duration-500 hover:scale-[1.03] hover:border-orange-200 backdrop-blur-sm">
                  {/* Decorative Elements */}
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-orange-400/20 via-orange-300/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-orange-200/10 to-transparent rounded-full blur-2xl -ml-16 -mb-16"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-gray-500 uppercase tracking-[0.15em] mb-1">Income</p>
                        <p className="text-[10px] text-gray-400 font-semibold">(excl. VAT)</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500"></div>
                        <div className="relative w-16 h-16 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z"/><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-600 via-orange-500 to-orange-600 tracking-tight leading-none">
                        {stats.totalIncome.toLocaleString()}
                      </p>
                      <p className="text-sm font-bold text-gray-600 tracking-wide">Br</p>
                    </div>
                    {/* Bottom accent line */}
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-orange-500/50 to-transparent"></div>
                  </div>
                </div>

                {/* VAT Card - Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-orange-50/30 to-white border-2 border-orange-100 shadow-[0_8px_30px_rgb(251,146,60,0.12)] hover:shadow-[0_20px_60px_rgb(251,146,60,0.25)] transition-all duration-500 hover:scale-[1.03] hover:border-orange-200 backdrop-blur-sm">
                  {/* Decorative Elements */}
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-orange-400/20 via-orange-300/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-orange-200/10 to-transparent rounded-full blur-2xl -ml-16 -mb-16"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-gray-500 uppercase tracking-[0.15em] mb-1">Total VAT</p>
                        <p className="text-[10px] text-gray-400 font-semibold">Collected</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500"></div>
                        <div className="relative w-16 h-16 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-600 via-orange-500 to-orange-600 tracking-tight leading-none">
                        {stats.totalVAT.toLocaleString()}
                      </p>
                      <p className="text-sm font-bold text-gray-600 tracking-wide">Br</p>
                    </div>
                    {/* Bottom accent line */}
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-orange-500/50 to-transparent"></div>
                  </div>
                </div>

                {/* Expenses Card - Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-red-50/30 to-white border-2 border-red-100 shadow-[0_8px_30px_rgb(239,68,68,0.12)] hover:shadow-[0_20px_60px_rgb(239,68,68,0.25)] transition-all duration-500 hover:scale-[1.03] hover:border-red-200 backdrop-blur-sm">
                  {/* Decorative Elements */}
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-red-400/20 via-red-300/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-red-200/10 to-transparent rounded-full blur-2xl -ml-16 -mb-16"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-gray-500 uppercase tracking-[0.15em] mb-1">Expenses</p>
                        <p className="text-[10px] text-gray-400 font-semibold">Total Spent</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-red-400 to-red-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500"></div>
                        <div className="relative w-16 h-16 bg-gradient-to-br from-red-500 via-red-600 to-red-700 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-red-600 via-red-500 to-red-600 tracking-tight leading-none">
                        {stats.totalExpense.toLocaleString()}
                      </p>
                      <p className="text-sm font-bold text-gray-600 tracking-wide">Br</p>
                    </div>
                    {/* Bottom accent line */}
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500/50 to-transparent"></div>
                  </div>
                </div>

                {/* Net Profit Card - Premium Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 border-2 border-orange-400/50 shadow-[0_10px_40px_rgb(249,115,22,0.35)] hover:shadow-[0_25px_80px_rgb(249,115,22,0.5)] transition-all duration-500 hover:scale-[1.03]">
                  {/* Decorative Elements */}
                  <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -mr-24 -mt-24 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-40 h-40 bg-black/10 rounded-full blur-3xl -ml-20 -mb-20 group-hover:scale-125 transition-transform duration-700"></div>
                  <div className="absolute inset-0 bg-gradient-to-tr from-white/5 via-transparent to-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-orange-50 uppercase tracking-[0.15em] mb-1">Net Profit</p>
                        <p className="text-[10px] text-orange-100 font-semibold">Total Earnings</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-white/30 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
                        <div className="relative w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-2xl group-hover:shadow-[0_20px_50px_rgba(255,255,255,0.3)] group-hover:scale-110 group-hover:rotate-6 group-hover:bg-white/30 transition-all duration-500 border border-white/20">
                          <svg className="w-8 h-8 text-white drop-shadow-2xl" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-white tracking-tight leading-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.3)]">
                        {stats.profit.toLocaleString()}
                      </p>
                      <p className="text-sm font-bold text-orange-50 tracking-wide">Br</p>
                    </div>
                    {/* Bottom accent line */}
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/50 to-transparent"></div>
                    {/* Shine effect */}
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Operations Section */}
            <div className="mb-10">
              <div className="relative mb-8 pb-4 border-b-2 border-gradient-to-r from-transparent via-orange-200 to-transparent">
                <h2 className="text-3xl font-black text-gray-900 mb-2 flex items-center gap-4">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl blur-xl opacity-30"></div>
                    <span className="relative block w-2 h-10 bg-gradient-to-b from-orange-500 via-orange-600 to-orange-700 rounded-full shadow-lg"></span>
                  </div>
                  <span className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent tracking-tight">Operations</span>
                </h2>
                <p className="text-sm text-gray-500 font-semibold ml-16">Daily operational statistics and activity</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Cashier Pending Card - Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-orange-50/30 to-white border-2 border-orange-100 shadow-[0_8px_30px_rgb(251,146,60,0.12)] hover:shadow-[0_20px_60px_rgb(251,146,60,0.25)] transition-all duration-500 hover:scale-[1.03] hover:border-orange-200 backdrop-blur-sm">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-orange-400/20 via-orange-300/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-orange-200/10 to-transparent rounded-full blur-2xl -ml-16 -mb-16"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-gray-500 uppercase tracking-[0.15em] mb-1">Cashier</p>
                        <p className="text-[10px] text-gray-400 font-semibold">Pending</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500"></div>
                        <div className="relative w-16 h-16 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V8a2 2 0 00-2-2h-5L9 4H4zm7 5a1 1 0 10-2 0v1H8a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V9z" clipRule="evenodd"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-600 via-orange-500 to-orange-600 tracking-tight leading-none">
                        {stats.cashierPending.toLocaleString()}
                      </p>
                      <p className="text-sm font-bold text-gray-600 tracking-wide">Br</p>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-orange-500/50 to-transparent"></div>
                  </div>
                </div>

                {/* Table Calls Card - Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-orange-50/30 to-white border-2 border-orange-100 shadow-[0_8px_30px_rgb(251,146,60,0.12)] hover:shadow-[0_20px_60px_rgb(251,146,60,0.25)] transition-all duration-500 hover:scale-[1.03] hover:border-orange-200 backdrop-blur-sm">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-orange-400/20 via-orange-300/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-orange-200/10 to-transparent rounded-full blur-2xl -ml-16 -mb-16"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-gray-500 uppercase tracking-[0.15em] mb-1">Table Calls</p>
                        <p className="text-[10px] text-gray-400 font-semibold">Active Requests</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500"></div>
                        <div className="relative w-16 h-16 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-600 via-orange-500 to-orange-600 tracking-tight leading-none">
                        {stats.currentTableCalls}
                      </p>
                      <p className="text-sm font-bold text-gray-600 tracking-wide">Calls</p>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-orange-500/50 to-transparent"></div>
                  </div>
                </div>

                {/* Total Orders Card - Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-orange-50/30 to-white border-2 border-orange-100 shadow-[0_8px_30px_rgb(251,146,60,0.12)] hover:shadow-[0_20px_60px_rgb(251,146,60,0.25)] transition-all duration-500 hover:scale-[1.03] hover:border-orange-200 backdrop-blur-sm">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-orange-400/20 via-orange-300/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-orange-200/10 to-transparent rounded-full blur-2xl -ml-16 -mb-16"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-gray-500 uppercase tracking-[0.15em] mb-1">Total Orders</p>
                        <p className="text-[10px] text-gray-400 font-semibold">All Time</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500"></div>
                        <div className="relative w-16 h-16 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-600 via-orange-500 to-orange-600 tracking-tight leading-none">
                        {stats.totalOrders}
                      </p>
                      <p className="text-sm font-bold text-gray-600 tracking-wide">Orders</p>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-orange-500/50 to-transparent"></div>
                  </div>
                </div>

                {/* Menu Items Card - Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-orange-50/30 to-white border-2 border-orange-100 shadow-[0_8px_30px_rgb(251,146,60,0.12)] hover:shadow-[0_20px_60px_rgb(251,146,60,0.25)] transition-all duration-500 hover:scale-[1.03] hover:border-orange-200 backdrop-blur-sm">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-orange-400/20 via-orange-300/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-orange-200/10 to-transparent rounded-full blur-2xl -ml-16 -mb-16"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-gray-500 uppercase tracking-[0.15em] mb-1">Menu Items</p>
                        <p className="text-[10px] text-gray-400 font-semibold">Available</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500"></div>
                        <div className="relative w-16 h-16 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-600 via-orange-500 to-orange-600 tracking-tight leading-none">
                        {stats.totalMenuItems}
                      </p>
                      <p className="text-sm font-bold text-gray-600 tracking-wide">Items</p>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-orange-500/50 to-transparent"></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Kitchen Section */}
            <div className="mb-10">
              <div className="relative mb-8 pb-4 border-b-2 border-gradient-to-r from-transparent via-orange-200 to-transparent">
                <h2 className="text-3xl font-black text-gray-900 mb-2 flex items-center gap-4">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl blur-xl opacity-30"></div>
                    <span className="relative block w-2 h-10 bg-gradient-to-b from-orange-500 via-orange-600 to-red-600 rounded-full shadow-lg"></span>
                  </div>
                  <span className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent tracking-tight">Kitchen Status</span>
                </h2>
                <p className="text-sm text-gray-500 font-semibold ml-16">Order preparation and completion tracking</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Pending Card - Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-red-50/30 to-white border-2 border-red-100 shadow-[0_8px_30px_rgb(239,68,68,0.12)] hover:shadow-[0_20px_60px_rgb(239,68,68,0.25)] transition-all duration-500 hover:scale-[1.03] hover:border-red-200 backdrop-blur-sm">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-red-400/20 via-red-300/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-red-200/10 to-transparent rounded-full blur-2xl -ml-16 -mb-16"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-gray-500 uppercase tracking-[0.15em] mb-1">Pending</p>
                        <p className="text-[10px] text-gray-400 font-semibold">Awaiting Action</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-red-400 to-red-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500"></div>
                        <div className="relative w-16 h-16 bg-gradient-to-br from-red-500 via-red-600 to-red-700 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-red-600 via-red-500 to-red-600 tracking-tight leading-none">
                        {stats.pendingOrders}
                      </p>
                      <p className="text-sm font-bold text-gray-600 tracking-wide">Orders</p>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500/50 to-transparent"></div>
                  </div>
                </div>

                {/* Preparing Card - Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-orange-50/30 to-white border-2 border-orange-100 shadow-[0_8px_30px_rgb(251,146,60,0.12)] hover:shadow-[0_20px_60px_rgb(251,146,60,0.25)] transition-all duration-500 hover:scale-[1.03] hover:border-orange-200 backdrop-blur-sm">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-orange-400/20 via-orange-300/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-orange-200/10 to-transparent rounded-full blur-2xl -ml-16 -mb-16"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-gray-500 uppercase tracking-[0.15em] mb-1">Preparing</p>
                        <p className="text-[10px] text-gray-400 font-semibold">In Progress</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500"></div>
                        <div className="relative w-16 h-16 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-600 via-orange-500 to-orange-600 tracking-tight leading-none">
                        {stats.preparingOrders}
                      </p>
                      <p className="text-sm font-bold text-gray-600 tracking-wide">Orders</p>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-orange-500/50 to-transparent"></div>
                  </div>
                </div>

                {/* Ready Card - Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-orange-50/30 to-white border-2 border-orange-100 shadow-[0_8px_30px_rgb(251,146,60,0.12)] hover:shadow-[0_20px_60px_rgb(251,146,60,0.25)] transition-all duration-500 hover:scale-[1.03] hover:border-orange-200 backdrop-blur-sm">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-orange-400/20 via-orange-300/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-orange-200/10 to-transparent rounded-full blur-2xl -ml-16 -mb-16"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-gray-500 uppercase tracking-[0.15em] mb-1">Ready</p>
                        <p className="text-[10px] text-gray-400 font-semibold">For Pickup</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500"></div>
                        <div className="relative w-16 h-16 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-600 via-orange-500 to-orange-600 tracking-tight leading-none">
                        {stats.readyOrders}
                      </p>
                      <p className="text-sm font-bold text-gray-600 tracking-wide">Orders</p>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-orange-500/50 to-transparent"></div>
                  </div>
                </div>

                {/* Delivered Card - Luxury Design */}
                <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-orange-50/30 to-white border-2 border-orange-100 shadow-[0_8px_30px_rgb(251,146,60,0.12)] hover:shadow-[0_20px_60px_rgb(251,146,60,0.25)] transition-all duration-500 hover:scale-[1.03] hover:border-orange-200 backdrop-blur-sm">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-orange-400/20 via-orange-300/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-orange-200/10 to-transparent rounded-full blur-2xl -ml-16 -mb-16"></div>
                  
                  <div className="relative p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-gray-500 uppercase tracking-[0.15em] mb-1">Delivered</p>
                        <p className="text-[10px] text-gray-400 font-semibold">Completed</p>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500"></div>
                        <div className="relative w-16 h-16 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-600 via-orange-500 to-orange-600 tracking-tight leading-none">
                        {stats.deliveredOrders}
                      </p>
                      <p className="text-sm font-bold text-gray-600 tracking-wide">Orders</p>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-orange-500/50 to-transparent"></div>
                  </div>
                </div>
              </div>er:scale-[1.02] hover:border-orange-400 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-orange-50 to-transparent rounded-bl-full opacity-60"></div>
                  <div className="relative">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Preparing</p>
                        <p className="text-[10px] text-gray-400">In Progress</p>
                      </div>
                      <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-orange-50 rounded-xl flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:scale-110 transition-all duration-300">
                        <svg className="w-6 h-6 text-orange-600" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                      </div>
                    </div>
                    <p className="text-3xl font-black text-orange-600 tracking-tight">
                      {stats.preparingOrders}
                    </p>
                    <p className="text-sm font-semibold text-gray-600 mt-1">Orders</p>
                  </div>
                </div>

                {/* Ready Card */}
                <div className="group bg-white rounded-2xl p-6 border border-orange-200 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-orange-400 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-orange-50 to-transparent rounded-bl-full opacity-60"></div>
                  <div className="relative">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Ready</p>
                        <p className="text-[10px] text-gray-400">For Pickup</p>
                      </div>
                      <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-orange-50 rounded-xl flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:scale-110 transition-all duration-300">
                        <svg className="w-6 h-6 text-orange-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                      </div>
                    </div>
                    <p className="text-3xl font-black text-orange-600 tracking-tight">
                      {stats.readyOrders}
                    </p>
                    <p className="text-sm font-semibold text-gray-600 mt-1">Orders</p>
                  </div>
                </div>

                {/* Delivered Card */}
                <div className="group bg-white rounded-2xl p-6 border border-orange-200 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-orange-400 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-orange-50 to-transparent rounded-bl-full opacity-60"></div>
                  <div className="relative">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Delivered</p>
                        <p className="text-[10px] text-gray-400">Completed</p>
                      </div>
                      <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-orange-50 rounded-xl flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:scale-110 transition-all duration-300">
                        <svg className="w-6 h-6 text-orange-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                      </div>
                    </div>
                    <p className="text-3xl font-black text-orange-600 tracking-tight">
                      {stats.deliveredOrders}
                    </p>
                    <p className="text-sm font-semibold text-gray-600 mt-1">Orders</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tables & Waiters Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
              {/* Tables */}
              <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-gray-50 to-transparent rounded-bl-full opacity-60"></div>
                <div className="relative">
                  <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-gray-100 to-gray-50 rounded-xl flex items-center justify-center shadow-md">
                      <svg className="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 20 20"><path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/></svg>
                    </div>
                    Table Management
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300">
                      <span className="text-sm font-bold text-gray-700 tracking-wide">Total Tables</span>
                      <span className="text-2xl font-black text-gray-900">{stats.totalTables}</span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300">
                      <span className="text-sm font-bold text-orange-700 tracking-wide">Available</span>
                      <span className="text-2xl font-black text-orange-600">{stats.availableTables}</span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-red-50 to-red-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300">
                      <span className="text-sm font-bold text-red-700 tracking-wide">Occupied</span>
                      <span className="text-2xl font-black text-red-600">{stats.totalTables - stats.availableTables}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Attendance */}
              <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-gray-50 to-transparent rounded-bl-full opacity-60"></div>
                <div className="relative">
                  <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-gray-100 to-gray-50 rounded-xl flex items-center justify-center shadow-md">
                      <svg className="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 20 20"><path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"/></svg>
                    </div>
                    Staff Attendance
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300">
                      <span className="text-sm font-bold text-gray-700 tracking-wide">Total Staff</span>
                      <span className="text-2xl font-black text-gray-900">{stats.totalStaff}</span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300">
                      <span className="text-sm font-bold text-orange-700 tracking-wide">Present</span>
                      <span className="text-2xl font-black text-orange-600">{stats.present}</span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300">
                      <span className="text-sm font-bold text-orange-700 tracking-wide">Late</span>
                      <span className="text-2xl font-black text-orange-600">{stats.late}</span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-red-50 to-red-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300">
                      <span className="text-sm font-bold text-red-700 tracking-wide">Absent</span>
                      <span className="text-2xl font-black text-red-600">{stats.absent}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Robot Status - Premium Design */}
              <div className="bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 rounded-2xl p-6 border border-orange-400 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-black/10 rounded-full -ml-16 -mb-16"></div>
                <div className="relative">
                  <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-lg">
                      <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd"/><path d="M2 13.692V16a2 2 0 002 2h12a2 2 0 002-2v-2.308A24.974 24.974 0 0110 15c-2.796 0-5.487-.46-8-1.308z"/></svg>
                    </div>
                    Robot Status
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-white/20 backdrop-blur-sm rounded-xl shadow-lg hover:shadow-xl hover:bg-white/25 transition-all duration-300">
                      <span className="text-sm font-bold text-white tracking-wide">Status</span>
                      <span className="text-xl font-black text-white">{stats.robotStatus}</span>
                    </div>
                    {stats.robotBattery !== undefined && (
                      <div className="p-4 bg-white/20 backdrop-blur-sm rounded-xl shadow-lg hover:shadow-xl hover:bg-white/25 transition-all duration-300">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-sm font-bold text-white tracking-wide">Battery</span>
                          <span className="text-xl font-black text-white">{stats.robotBattery}%</span>
                        </div>
                        <div className="w-full h-3 bg-white/30 rounded-full overflow-hidden shadow-inner">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 shadow-md ${
                              stats.robotBattery > 60 ? 'bg-orange-300' :
                              stats.robotBattery > 30 ? 'bg-orange-300' : 'bg-red-400'
                            }`}
                            style={{ width: `${stats.robotBattery}%` }}
                          ></div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Waiters Section */}
            <div className="mb-10">
              <div className="relative mb-8 pb-4 border-b-2 border-gradient-to-r from-transparent via-orange-200 to-transparent">
                <h2 className="text-3xl font-black text-gray-900 mb-2 flex items-center gap-4">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl blur-xl opacity-30"></div>
                    <span className="relative block w-2 h-10 bg-gradient-to-b from-orange-500 via-orange-600 to-orange-700 rounded-full shadow-lg"></span>
                  </div>
                  <span className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent tracking-tight">Waiter Assignments</span>
                </h2>
                <p className="text-sm text-gray-500 font-semibold ml-16">Staff allocation and table coverage</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {stats.waiters.length === 0 ? (
                  <div className="col-span-full bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-12 text-center border-2 border-dashed border-gray-300 shadow-inner">
                    <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"/>
                    </svg>
                    <p className="text-gray-600 font-bold text-lg">No waiters assigned yet</p>
                    <p className="text-gray-400 text-sm mt-2">Assign waiters to tables to see them here</p>
                  </div>
                ) : (
                  stats.waiters.map((waiter, index) => (
                    <div 
                      key={index}
                      className="group bg-white rounded-2xl p-6 border border-orange-200 shadow-lg hover:shadow-xl hover:border-orange-400 transition-all duration-300 hover:scale-[1.02] relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-orange-50 to-transparent rounded-bl-full opacity-60"></div>
                      <div className="relative">
                        <div className="flex items-center justify-between mb-4">
                          <div className="w-14 h-14 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all duration-300">
                            {waiter.name.charAt(0)}
                          </div>
                          <div className="px-4 py-2 bg-gradient-to-r from-orange-100 to-orange-50 rounded-full shadow-sm group-hover:shadow-md transition-all duration-300">
                            <span className="text-xs font-black text-orange-700 tracking-wide">{waiter.assignedTables} Tables</span>
                          </div>
                        </div>
                        <p className="text-lg font-black text-gray-900 tracking-tight">{waiter.name}</p>
                        <p className="text-sm text-gray-500 mt-1 font-semibold">Waiter</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Auto-refresh indicator */}
            <div className="text-center mt-12">
              <div className="inline-flex items-center gap-3 bg-white rounded-full px-6 py-3 shadow-lg border border-gray-200">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-500 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-600"></span>
                </span>
                <p className="text-xs text-gray-700 font-bold tracking-wide">Auto-refreshing every 5 seconds</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
