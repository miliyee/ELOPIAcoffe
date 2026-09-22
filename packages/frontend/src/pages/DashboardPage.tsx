import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useTableStore } from '../store/tableStore';
import { useLogoStore } from '../store/logoStore';
import { adminAPI } from '../services/api';
import SystemLogo from '../components/SystemLogo';

const DashboardPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const { logoImage } = useLogoStore();
  const waiterCalls = useTableStore((state) => state.waiterCalls);
  const acceptCall = useTableStore((state) => state.acceptCall);
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (user?.role === 'admin') {
        try {
          const response = await adminAPI.getDashboardOverview();
          setOverview(response.data.data);
        } catch (error) {
          console.error('Failed to fetch dashboard data:', error);
          // Set default mock data if API fails
          setOverview({
            todayOrders: 342,
            todayRevenue: 45200,
            activeTables: 6,
            pendingOrders: 12,
            totalTables: 8,
            activeStaff: 12,
            completedOrders: 285,
            avgOrderValue: 450
          });
        }
      } else {
        // For non-admin users, show mock data
        setOverview({
          todayOrders: 342,
          todayRevenue: 45200,
          activeTables: 6,
          pendingOrders: 12,
          totalTables: 8,
          activeStaff: 12,
          completedOrders: 285,
          avgOrderValue: 450
        });
      }
      setLoading(false);
    };

    fetchData();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-white">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 pb-24">
      <div className="max-w-7xl mx-auto px-4">
        {/* Premium Header */}
        <div className="py-8 mb-8 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {/* System Logo - MAXIMIZED */}
            <div className="flex items-center gap-3 mb-2" style={{ width: '120px', height: '120px' }}>
              <img
                src={logoImage || ''}
                className="w-full h-full object-contain"
                alt="Restaurant Logo"
                style={{ maxWidth: '120px', maxHeight: '120px' }}
              />
            </div>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
                <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                </svg>
              </div>
              <div>
                <h1 className="text-4xl font-bold text-gray-900">Dashboard</h1>
                <p className="text-sm text-gray-600 mt-2">Welcome back, <span className="font-semibold">{user?.name || 'Admin'}</span></p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-gray-900">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
              <p className="text-xs text-gray-500 mt-2">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
            </div>
          </div>
        </div>

        {overview && (
          <>
            {/* Secondary Metrics */}
            <div className="grid grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-lg transition-all hover:border-blue-200">
                <p className="text-gray-600 text-xs font-bold uppercase tracking-widest mb-3">Average Order Value</p>
                <p className="text-4xl font-bold text-gray-900 mb-2">320</p>
                <p className="text-sm text-gray-600">Birr per order</p>
              </div>
              <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-lg transition-all hover:border-blue-200">
                <p className="text-gray-600 text-xs font-bold uppercase tracking-widest mb-3">Conversion Rate</p>
                <p className="text-4xl font-bold text-gray-900 mb-2">68%</p>
                <p className="text-sm text-gray-600">Table to order</p>
              </div>
              <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-lg transition-all hover:border-blue-200">
                <p className="text-gray-600 text-xs font-bold uppercase tracking-widest mb-3">Current Customers</p>
                <p className="text-4xl font-bold text-gray-900 mb-2">24</p>
                <p className="text-sm text-gray-600">Currently dining</p>
              </div>
            </div>

            {/* Advanced Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Orders Chart */}
              <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-lg transition-all">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Orders Trend</h3>
                    <p className="text-sm text-gray-600 mt-1">Last 7 days performance</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-gray-900">245</p>
                    <p className="text-xs font-medium text-green-600">↑ 12.5%</p>
                  </div>
                </div>
                <div className="flex items-end justify-between h-64 gap-3">
                  {[20, 50, 40, 30, 45, 60, 35].map((val, idx) => (
                    <div key={idx} className="flex-1 group cursor-pointer">
                      <div className="relative h-full flex flex-col items-center justify-end">
                        <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-3 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap shadow-lg">
                          {Math.round(val / 5)} orders
                        </div>
                        <div className="w-full bg-gradient-to-t from-blue-600 via-blue-500 to-blue-400 rounded-t-xl transition-all group-hover:from-blue-700 group-hover:via-blue-600 group-hover:to-blue-500" style={{ height: `${val * 2}px` }}></div>
                      </div>
                      <p className="text-xs text-gray-600 font-semibold mt-3 text-center">Day {idx + 1}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Revenue Chart */}
              <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-lg transition-all">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Revenue Trend</h3>
                    <p className="text-sm text-gray-600 mt-1">Last 7 days performance</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-gray-900">2450M</p>
                    <p className="text-xs font-medium text-green-600">↑ 8.2%</p>
                  </div>
                </div>
                <div className="relative h-64">
                  <svg width="100%" height="100%" viewBox="0 0 400 220" preserveAspectRatio="none" className="drop-shadow-sm">
                    <defs>
                      <linearGradient id="revenueGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    <polyline points="0,160 50,125 100,85 150,105 200,65 250,95 300,75 350,40 400,25" fill="none" stroke="#10b981" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                    <polygon points="0,160 50,125 100,85 150,105 200,65 250,95 300,75 350,40 400,25 400,220 0,220" fill="url(#revenueGrad)"/>
                    <circle cx="0" cy="160" r="6" fill="#10b981" stroke="white" strokeWidth="2"/>
                    <circle cx="50" cy="125" r="6" fill="#10b981" stroke="white" strokeWidth="2"/>
                    <circle cx="100" cy="85" r="6" fill="#10b981" stroke="white" strokeWidth="2"/>
                    <circle cx="150" cy="105" r="6" fill="#10b981" stroke="white" strokeWidth="2"/>
                    <circle cx="200" cy="65" r="6" fill="#10b981" stroke="white" strokeWidth="2"/>
                    <circle cx="250" cy="95" r="6" fill="#10b981" stroke="white" strokeWidth="2"/>
                    <circle cx="300" cy="75" r="6" fill="#10b981" stroke="white" strokeWidth="2"/>
                    <circle cx="350" cy="40" r="6" fill="#10b981" stroke="white" strokeWidth="2"/>
                    <circle cx="400" cy="25" r="6" fill="#10b981" stroke="white" strokeWidth="2"/>
                  </svg>
                </div>
              </div>
            </div>

            {/* Pending Waiter Calls Management */}
            {waiterCalls.filter(c => c.status === 'pending').length > 0 && (
              <div className="mb-8 bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl p-6 border-2 border-yellow-300 shadow-md">
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <svg className="w-6 h-6 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                  </svg>
                  Pending Waiter Calls ({waiterCalls.filter(c => c.status === 'pending').length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {waiterCalls.filter(c => c.status === 'pending').map((call) => (
                    <div key={call.id} className="bg-white rounded-xl p-4 border-2 border-yellow-200 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-gray-900">Table {call.tableNumber}</p>
                        <p className="text-sm text-gray-600 mt-1">Called: {call.timestamp}</p>
                        <p className="text-xs text-gray-500 mt-1">Assigned to: {call.assignedWaiterId ? call.assignedWaiterId : 'Unassigned'}</p>
                      </div>
                      <button
                        onClick={() => acceptCall(call.id)}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold transition-all shadow-md hover:shadow-lg"
                      >
                        Assign
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bottom Analytics Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Order Status */}
              <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-lg transition-all">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Order Status</h3>
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-gradient-to-r from-blue-600 to-blue-400"></div>
                        <span className="text-sm font-semibold text-gray-700">Completed</span>
                      </div>
                      <span className="text-sm font-bold text-gray-900">180</span>
                    </div>
                    <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-blue-600 to-blue-400 rounded-full" style={{ width: '75%' }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-gradient-to-r from-yellow-600 to-yellow-400"></div>
                        <span className="text-sm font-semibold text-gray-700">In Progress</span>
                      </div>
                      <span className="text-sm font-bold text-gray-900">45</span>
                    </div>
                    <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-yellow-600 to-yellow-400 rounded-full" style={{ width: '18%' }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-gradient-to-r from-red-600 to-red-400"></div>
                        <span className="text-sm font-semibold text-gray-700">Pending</span>
                      </div>
                      <span className="text-sm font-bold text-gray-900">20</span>
                    </div>
                    <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-red-600 to-red-400 rounded-full" style={{ width: '8%' }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Peak Hours */}
              <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-lg transition-all">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Peak Hours</h3>
                <div className="space-y-3">
                  <div className="p-4 bg-gray-50 rounded-xl border-2 border-gray-200 hover:border-blue-400 transition-all cursor-pointer group">
                    <p className="text-sm font-bold text-gray-900">12:00 - 14:00</p>
                    <p className="text-xs text-gray-600 mt-1 group-hover:text-gray-700">45 orders</p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-xl border-2 border-green-300 hover:border-green-500 transition-all cursor-pointer group">
                    <p className="text-sm font-bold text-green-900">19:00 - 21:00</p>
                    <p className="text-xs text-green-700 font-semibold mt-1">78 orders (Peak)</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-xl border-2 border-gray-200 hover:border-blue-400 transition-all cursor-pointer group">
                    <p className="text-sm font-bold text-gray-900">18:00 - 19:00</p>
                    <p className="text-xs text-gray-600 mt-1 group-hover:text-gray-700">32 orders</p>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-lg transition-all">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Recent Activity</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-4 pb-4 border-b-2 border-gray-200">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
                      <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Order #245 completed</p>
                      <p className="text-xs text-gray-500 mt-1">2 minutes ago</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4 pb-4 border-b-2 border-gray-200">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">New order from Table 7</p>
                      <p className="text-xs text-gray-500 mt-1">5 minutes ago</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
                      <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Revenue +2450M</p>
                      <p className="text-xs text-gray-500 mt-1">10 minutes ago</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
