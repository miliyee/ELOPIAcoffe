import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { API_ENDPOINTS } from '../config/api';
import { ElopiaLogo } from '../components/ElopiaLogo';

// Ethiopian Time Converter
const convertToEthiopianTime = (date: Date) => {
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();

  // Ethiopian time starts at 6 AM (international)
  // 6 AM = 0:00 (12:00 AM Ethiopian)
  // 12 PM = 6:00 (6:00 AM Ethiopian)
  // 6 PM = 12:00 (12:00 PM Ethiopian)
  // 12 AM = 18:00 (6:00 PM Ethiopian)
  
  hours = (hours + 18) % 24; // Shift by 6 hours back (24 - 6 = 18)
  
  // Determine day/night in Ethiopian context
  const period = hours >= 12 ? 'ማታ' : 'ሰዓት'; // ማታ = night (PM), ሰዓት = hour/time (AM)
  
  // Convert to 12-hour format
  const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  
  // Format with leading zeros
  const formattedHours = displayHours.toString().padStart(2, '0');
  const formattedMinutes = minutes.toString().padStart(2, '0');
  const formattedSeconds = seconds.toString().padStart(2, '0');
  
  return `${formattedHours}:${formattedMinutes}:${formattedSeconds} ${period}`;
};

// Ethiopian Calendar Converter
const convertToEthiopianDate = (date: Date) => {
  const gregorianYear = date.getFullYear();
  const gregorianMonth = date.getMonth() + 1;
  const gregorianDay = date.getDate();

  // Ethiopian months in Amharic
  const ethiopianMonths = [
    'መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት',
    'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'
  ];

  // Ethiopian weekdays in Amharic
  const ethiopianWeekdays = [
    'እሁድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'
  ];

  let ethYear = gregorianYear - 7;
  let ethMonth: number;
  let ethDay: number;

  // Simplified conversion algorithm
  // Ethiopian New Year is around September 11 (or 12 in leap years)
  if (gregorianMonth < 9 || (gregorianMonth === 9 && gregorianDay < 11)) {
    ethYear -= 1;
  }

  // Approximate day of Ethiopian year
  const startOfEthYear = new Date(gregorianYear, 8, 11); // Sept 11
  if (date < startOfEthYear) {
    startOfEthYear.setFullYear(gregorianYear - 1);
  }

  const dayOfEthYear = Math.floor((date.getTime() - startOfEthYear.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  // Each Ethiopian month has 30 days, except Pagumen (13th month) with 5-6 days
  ethMonth = Math.min(Math.floor((dayOfEthYear - 1) / 30) + 1, 13);
  ethDay = ((dayOfEthYear - 1) % 30) + 1;

  // Handle 13th month (Pagumen)
  if (ethMonth === 13) {
    const maxPagumenDays = (ethYear % 4 === 3) ? 6 : 5;
    if (ethDay > maxPagumenDays) {
      ethMonth = 1;
      ethDay = ethDay - maxPagumenDays;
      ethYear += 1;
    }
  }

  const weekday = ethiopianWeekdays[date.getDay()];
  const monthName = ethiopianMonths[ethMonth - 1];

  return {
    year: ethYear,
    month: ethMonth,
    day: ethDay,
    weekday,
    monthName,
    formatted: `ዕለተ : ${weekday}, ${monthName} ${ethDay}, ${ethYear}`
  };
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

const AdminDashboardPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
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
        
        console.log('🔄 Dashboard: Fetching stats...');
        
        // Fetch Finance Data from API
        let financeData = { totalIncome: 0, totalVAT: 0, totalExpense: 0, profit: 0 };
        try {
          const financeRes = await fetch(API_ENDPOINTS.financeTransactions);
          if (financeRes.ok) {
            const data = await financeRes.json();
            const transactions = data.data || [];
            console.log('💰 Finance transactions:', transactions.length);
            
            financeData.totalIncome = transactions
              .filter((t: any) => t.type === 'income')
              .reduce((sum: number, t: any) => sum + (t.amountExclVAT || t.amount || 0), 0);
            
            financeData.totalVAT = transactions
              .filter((t: any) => t.type === 'income')
              .reduce((sum: number, t: any) => sum + (t.vatAmount || 0), 0);
            
            financeData.totalExpense = transactions
              .filter((t: any) => t.type === 'expense')
              .reduce((sum: number, t: any) => sum + (t.amount || 0), 0);
            
            financeData.profit = financeData.totalIncome - financeData.totalExpense;
          }
        } catch (err) {
          console.warn('⚠️ Failed to fetch finance:', err);
        }
        
        console.log('💰 Finance data:', financeData);

        // Fetch Orders from API
        let cashierPending = 0;
        let restaurantOrders: any[] = [];
        try {
          const ordersRes = await fetch(API_ENDPOINTS.orders);
          if (ordersRes.ok) {
            const data = await ordersRes.json();
            restaurantOrders = data.data || [];
            console.log('📦 Restaurant orders:', restaurantOrders.length);
            
            const pendingOrders = restaurantOrders.filter((o: any) => 
              o.status === 'pending' || o.status === 'ready' || o.status === 'preparing'
            );
            cashierPending = pendingOrders.reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);
            console.log('💵 Cashier pending:', cashierPending);
          }
        } catch (err) {
          console.warn('⚠️ Failed to fetch orders:', err);
        }

        // Parse Waiter Calls from API
        let currentTableCalls = 0;
        try {
          const waiterCallsRes = await fetch(API_ENDPOINTS.waiterCalls);
          if (waiterCallsRes.ok) {
            const data = await waiterCallsRes.json();
            const calls = data.data || [];
            currentTableCalls = calls.filter((c: any) => c.status === 'pending').length;
            console.log('📞 Waiter calls:', currentTableCalls);
          }
        } catch (err) {
          console.warn('⚠️ Failed to fetch waiter calls:', err);
        }

        // Calculate Kitchen Orders from fetched orders
        let kitchenData = { pendingOrders: 0, preparingOrders: 0, readyOrders: 0, deliveredOrders: 0 };
        kitchenData.pendingOrders = restaurantOrders.filter((o: any) => o.status === 'pending').length;
        kitchenData.preparingOrders = restaurantOrders.filter((o: any) => o.status === 'preparing').length;
        kitchenData.readyOrders = restaurantOrders.filter((o: any) => o.status === 'ready').length;
        kitchenData.deliveredOrders = restaurantOrders.filter((o: any) => 
          o.status === 'delivered' || o.status === 'completed' || o.status === 'paid'
        ).length;
        console.log('🍳 Kitchen data:', kitchenData);

        // Parse Tables from API
        let tableData = { totalTables: 0, availableTables: 0 };
        try {
          const tablesRes = await fetch(API_ENDPOINTS.tables);
          if (tablesRes.ok) {
            const data = await tablesRes.json();
            const tables = data.data || [];
            tableData.totalTables = tables.length;
            tableData.availableTables = tables.filter((t: any) => t.status === 'available').length;
            console.log('🪑 Tables:', tableData);
          }
        } catch (err) {
          console.warn('⚠️ Failed to fetch tables:', err);
        }

        // Parse Waiters from API
        let waitersData: Array<{ name: string; assignedTables: number }> = [];
        try {
          const waitersRes = await fetch(`${API_ENDPOINTS.users}?role=waiter`);
          if (waitersRes.ok) {
            const data = await waitersRes.json();
            const waiters = data.data || [];
            
            // Fetch waiter assignments from API
            let assignments: any = {};
            try {
              const assignmentsRes = await fetch(API_ENDPOINTS.waiterAssignments);
              if (assignmentsRes.ok) {
                const assignData = await assignmentsRes.json();
                const allAssignments = assignData.data || [];
                // Create map of waiterId to table count
                allAssignments.forEach((a: any) => {
                  assignments[a.waiterId] = a.tableIds || [];
                });
              }
            } catch (err) {
              console.warn('⚠️ Failed to fetch assignments:', err);
            }
            
            waitersData = waiters.map((w: any) => ({
              name: `${w.firstName || ''} ${w.lastName || ''}`.trim() || w.username || 'Waiter',
              assignedTables: (assignments[w._id] || []).length
            }));
            console.log('👨‍💼 Waiters:', waitersData.length);
          }
        } catch (err) {
          console.warn('⚠️ Failed to fetch waiters:', err);
        }

        // Fetch Menu Items from API
        let totalMenuItems = 0;
        try {
          const menuRes = await fetch(API_ENDPOINTS.menuItems);
          if (menuRes.ok) {
            const data = await menuRes.json();
            const menuItems = data.data || [];
            totalMenuItems = menuItems.length;
            console.log('📖 Menu items:', totalMenuItems);
          }
        } catch (err) {
          console.warn('⚠️ Failed to fetch menu:', err);
        }

        // Total Orders already calculated from fetched orders
        let totalOrders = restaurantOrders.length;
        console.log('📋 Total orders:', totalOrders);

        // Fetch Attendance from API
        let attendanceData = { totalStaff: 0, present: 0, late: 0, absent: 0 };
        try {
          const attendanceRes = await fetch(API_ENDPOINTS.attendanceToday);
          if (attendanceRes.ok) {
            const data = await attendanceRes.json();
            const todayRecords = data.data || [];
            
            // Fetch total staff count
            try {
              const usersRes = await fetch(API_ENDPOINTS.users);
              if (usersRes.ok) {
                const userData = await usersRes.json();
                attendanceData.totalStaff = (userData.data || []).length;
              }
            } catch (err) {
              attendanceData.totalStaff = todayRecords.length;
            }
            
            attendanceData.present = todayRecords.filter((a: any) => 
              a.status === 'present' || a.status === 'on-time'
            ).length;
            attendanceData.late = todayRecords.filter((a: any) => a.status === 'late').length;
            attendanceData.absent = attendanceData.totalStaff - attendanceData.present - attendanceData.late;
            console.log('👥 Attendance:', attendanceData);
          }
        } catch (err) {
          console.warn('⚠️ Failed to fetch attendance:', err);
        }

        // Fetch Robot Status from API
        let robotStatus = 'Offline';
        let robotBattery = 0;
        try {
          const robotsRes = await fetch(API_ENDPOINTS.robots);
          if (robotsRes.ok) {
            const data = await robotsRes.json();
            const robots = data.data || [];
            if (robots.length > 0) {
              const activeRobot = robots[0];
              robotStatus = activeRobot.status || 'Idle';
              robotBattery = activeRobot.battery || 0;
            }
          }
        } catch (err) {
          console.warn('⚠️ Failed to fetch robots:', err);
        }
        console.log('🤖 Robot:', { robotStatus, robotBattery });

        const finalStats = {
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
        };
        
        console.log('✅ Final stats:', finalStats);
        setStats(finalStats);

      } catch (error) {
        console.error('❌ Failed to fetch dashboard stats:', error);
        // Set default stats on error
        setStats({
          totalIncome: 0,
          totalVAT: 0,
          totalExpense: 0,
          profit: 0,
          cashierPending: 0,
          currentTableCalls: 0,
          pendingOrders: 0,
          preparingOrders: 0,
          readyOrders: 0,
          deliveredOrders: 0,
          totalTables: 0,
          availableTables: 0,
          waiters: [],
          totalMenuItems: 0,
          totalOrders: 0,
          totalStaff: 0,
          present: 0,
          late: 0,
          absent: 0,
          robotStatus: 'Offline',
          robotBattery: 0
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardStats();
    
    // Refresh every 30 seconds for real-time updates (less disruptive)
    const interval = setInterval(fetchDashboardStats, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-50 to-white">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-semibold text-lg">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 pb-20">
      <div className="max-w-[1800px] mx-auto px-3 sm:px-4 lg:px-6">
        {/* Header - Compact for Mobile */}
        <div className="mb-4 sm:mb-6">
          <div className="bg-white rounded-lg sm:rounded-2xl p-2.5 sm:p-6 border border-gray-200 sm:border-2 sm:border-orange-100 shadow-md sm:shadow-xl relative overflow-hidden">
            {/* Decorative background elements - Hidden on mobile */}
            <div className="hidden sm:block absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-orange-100/30 to-transparent rounded-full blur-3xl -mr-32 -mt-32"></div>
            <div className="hidden sm:block absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-orange-100/30 to-transparent rounded-full blur-3xl -ml-24 -mb-24"></div>
            
            <div className="relative">
              {/* Mobile Layout - Stacked */}
              <div className="sm:hidden space-y-2">
                {/* Logo + Title Row */}
                <div className="flex items-center gap-2">
                  <ElopiaLogo size="sm" />
                  <div className="flex-1 min-w-0">
                    <h1 className="text-base font-black text-gray-900 truncate leading-tight">
                      Real-Time Dashboard
                    </h1>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse"></div>
                      <p className="text-[10px] font-medium text-gray-600 truncate">
                        Welcome, <span className="font-bold text-orange-600">{user?.firstName || 'Admin'}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Time + Date Row */}
                <div className="flex items-center gap-1.5">
                  {/* Time */}
                  <div className="flex-1 bg-orange-50 rounded-lg px-2 py-1.5 border border-orange-200">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 bg-gradient-to-br from-orange-500 to-orange-600 rounded flex items-center justify-center flex-shrink-0">
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <p className="text-xs font-black text-gray-900 truncate">
                        {convertToEthiopianTime(currentTime)}
                      </p>
                    </div>
                  </div>

                  {/* Date */}
                  <div className="flex-1 bg-orange-50 rounded-lg px-2 py-1.5 border border-orange-200">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 bg-gradient-to-br from-orange-500 to-orange-600 rounded flex items-center justify-center flex-shrink-0">
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <p className="text-[9px] font-bold text-gray-900 truncate leading-tight">
                        {convertToEthiopianDate(currentTime).formatted}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Desktop Layout - Original */}
              <div className="hidden sm:flex items-center justify-between">
                {/* Left: Logo & Title Section */}
                <div className="flex items-center gap-5">
                  <ElopiaLogo size="lg" showGlow />
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="h-12 w-1.5 bg-gradient-to-b from-orange-500 via-orange-600 to-orange-600 rounded-full shadow-lg"></div>
                      <h1 className="text-4xl font-black bg-gradient-to-r from-gray-900 via-orange-900 to-orange-900 bg-clip-text text-transparent">
                        Real-Time Dashboard
                      </h1>
                    </div>
                    <div className="flex items-center gap-2 ml-5">
                      <div className="relative">
                        <div className="w-2.5 h-2.5 bg-orange-500 rounded-full animate-pulse"></div>
                        <div className="absolute inset-0 w-2.5 h-2.5 bg-orange-400 rounded-full animate-ping"></div>
                      </div>
                      <p className="text-sm font-medium text-gray-600">
                        Welcome, <span className="font-bold bg-gradient-to-r from-orange-600 to-orange-600 bg-clip-text text-transparent">{user?.firstName || 'Admin'}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right: Compact Time & Date */}
                <div className="flex items-center gap-3">
                  {/* Time Badge */}
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-orange-200 shadow-md hover:shadow-lg transition-shadow">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow-sm">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold text-orange-600 uppercase tracking-wide">Time</p>
                        <p className="text-lg font-black text-gray-900 leading-none">
                          {convertToEthiopianTime(currentTime)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Date Badge */}
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-orange-200 shadow-md hover:shadow-lg transition-shadow">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow-sm">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold text-orange-600 uppercase tracking-wide">Date</p>
                        <p className="text-sm font-bold text-gray-900 leading-none whitespace-nowrap">
                          {convertToEthiopianDate(currentTime).formatted}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {stats && (
          <>
            {/* Finance Section */}
            <div className="mb-4 sm:mb-8">
              <h2 className="text-lg sm:text-2xl font-bold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2 px-1">
                <span className="w-1 sm:w-2 h-6 sm:h-8 bg-gradient-to-b from-orange-500 to-orange-600 rounded-full"></span>
                Financial Overview
              </h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-gray-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">Income</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-orange-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-orange-600">
                    {stats.totalIncome.toLocaleString()} Br
                  </p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-gray-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">VAT</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-orange-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-orange-600">
                    {stats.totalVAT.toLocaleString()} Br
                  </p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-gray-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">Expenses</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-red-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-red-600">
                    {stats.totalExpense.toLocaleString()} Br
                  </p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-orange-200 sm:border-2 shadow-lg hover:shadow-xl transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">Net Profit</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-gradient-to-br from-orange-100 to-orange-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-orange-600">
                    {stats.profit.toLocaleString()} Br
                  </p>
                </div>
              </div>
            </div>

            {/* Operations Section */}
            <div className="mb-4 sm:mb-8">
              <h2 className="text-lg sm:text-2xl font-bold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2 px-1">
                <span className="w-1 sm:w-2 h-6 sm:h-8 bg-gradient-to-b from-orange-500 to-orange-600 rounded-full"></span>
                Operations
              </h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-orange-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">Cashier</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-orange-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-orange-600">
                    {stats.cashierPending.toLocaleString()} Br
                  </p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-orange-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">Calls</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-orange-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-orange-600">
                    {stats.currentTableCalls}
                  </p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-gray-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">Orders</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-orange-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-orange-600">
                    {stats.totalOrders}
                  </p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-gray-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">Menu</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-orange-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-orange-600">
                    {stats.totalMenuItems}
                  </p>
                </div>
              </div>
            </div>

            {/* Kitchen Section */}
            <div className="mb-4 sm:mb-8">
              <h2 className="text-lg sm:text-2xl font-bold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2 px-1">
                <span className="w-1 sm:w-2 h-6 sm:h-8 bg-gradient-to-b from-orange-500 to-red-600 rounded-full"></span>
                Kitchen Status
              </h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-red-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">Pending</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-red-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-red-600">
                    {stats.pendingOrders}
                  </p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-orange-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">Preparing</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-orange-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-orange-600">
                    {stats.preparingOrders}
                  </p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-orange-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">Ready</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-orange-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-orange-600">
                    {stats.readyOrders}
                  </p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-6 border border-orange-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <p className="text-[9px] sm:text-sm font-bold text-gray-600 uppercase">Delivered</p>
                    <div className="w-7 h-7 sm:w-10 sm:h-10 bg-orange-100 rounded-md sm:rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-lg sm:text-3xl font-black text-orange-600">
                    {stats.deliveredOrders}
                  </p>
                </div>
              </div>
            </div>

            {/* Tables & Attendance & Robot Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 mb-4 sm:mb-8">
              {/* Tables */}
              <div className="bg-white rounded-lg sm:rounded-xl p-4 sm:p-6 border border-gray-200 sm:border-2 shadow-sm hover:shadow-md transition-all">
                <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2">
                  <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                  Table Management
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-semibold text-gray-700">Total Tables</span>
                    <span className="text-2xl font-black text-gray-900">{stats.totalTables}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                    <span className="text-sm font-semibold text-orange-700">Available</span>
                    <span className="text-2xl font-black text-orange-600">{stats.availableTables}</span>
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
                  <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  Staff Attendance
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-semibold text-gray-700">Total Staff</span>
                    <span className="text-2xl font-black text-gray-900">{stats.totalStaff}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                    <span className="text-sm font-semibold text-orange-700">Present</span>
                    <span className="text-2xl font-black text-orange-600">{stats.present}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                    <span className="text-sm font-semibold text-orange-700">Late</span>
                    <span className="text-2xl font-black text-orange-600">{stats.late}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <span className="text-sm font-semibold text-red-700">Absent</span>
                    <span className="text-2xl font-black text-red-600">{stats.absent}</span>
                  </div>
                </div>
              </div>

              {/* Robot Status */}
              <div className="bg-white rounded-xl p-6 border-2 border-orange-200 shadow-lg hover:shadow-xl transition-all">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-orange-100 to-orange-100 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  Robot Status
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg border border-orange-100">
                    <span className="text-sm font-semibold text-gray-700">Status</span>
                    <span className="text-xl font-black text-orange-600">{stats.robotStatus}</span>
                  </div>
                  {stats.robotBattery !== undefined && (
                    <div className="p-4 bg-orange-50 rounded-lg border border-orange-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-gray-700">Battery</span>
                        <span className="text-xl font-black text-orange-600">{stats.robotBattery}%</span>
                      </div>
                      <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all ${
                            stats.robotBattery > 60 ? 'bg-orange-500' :
                            stats.robotBattery > 30 ? 'bg-orange-500' : 'bg-red-500'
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
            <div className="mb-4 sm:mb-8">
              <h2 className="text-lg sm:text-2xl font-bold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2 px-1">
                <span className="w-1 sm:w-2 h-6 sm:h-8 bg-gradient-to-b from-orange-500 to-orange-600 rounded-full"></span>
                Waiter Assignments
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4">
                {stats.waiters.length === 0 ? (
                  <div className="col-span-full bg-gray-50 rounded-xl p-8 text-center border-2 border-dashed border-gray-300">
                    <p className="text-gray-500 font-semibold">No waiters assigned yet</p>
                  </div>
                ) : (
                  stats.waiters.map((waiter, index) => (
                    <div 
                      key={index}
                      className="bg-white rounded-xl p-6 border-2 border-orange-200 shadow-sm hover:shadow-md hover:border-orange-400 transition-all"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-md">
                          {waiter.name.charAt(0)}
                        </div>
                        <div className="px-3 py-1 bg-orange-100 rounded-full">
                          <span className="text-sm font-bold text-orange-700">{waiter.assignedTables} Tables</span>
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
                <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></span>
                Auto-refreshing every 30 seconds
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboardPage;
