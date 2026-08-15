import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { adminAPI } from '../services/api';

const DashboardPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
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
        }
      }
      setLoading(false);
    };

    fetchData();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-gray-600">Welcome back, {user?.firstName}!</p>
      </div>

      {/* Dashboard Cards */}
      {overview && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Today's Revenue Card */}
          <div className="card">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-600 text-sm font-medium">Today's Revenue</p>
                <p className="text-3xl font-bold text-primary-600 mt-2">
                  ${overview.todayRevenue || 0}
                </p>
              </div>
              <span className="text-3xl">💰</span>
            </div>
          </div>

          {/* Total Asset Card */}
          <div className="card">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-600 text-sm font-medium">Total Asset</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  ${overview.totalAsset || 0}
                </p>
              </div>
              <span className="text-3xl">📊</span>
            </div>
          </div>

          {/* Today's Orders Card */}
          <div className="card">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-600 text-sm font-medium">Today's Orders</p>
                <p className="text-3xl font-bold text-accent-500 mt-2">
                  {overview.todayOrders || 0}
                </p>
              </div>
              <span className="text-3xl">📦</span>
            </div>
          </div>

          {/* Pending Orders Card */}
          <div className="card">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-600 text-sm font-medium">Pending Orders</p>
                <p className="text-3xl font-bold text-yellow-600 mt-2">
                  {overview.pendingOrders || 0}
                </p>
              </div>
              <span className="text-3xl">⏳</span>
            </div>
          </div>

          {/* Completed Orders Card */}
          <div className="card">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-600 text-sm font-medium">Completed Orders</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {overview.completedOrders || 0}
                </p>
              </div>
              <span className="text-3xl">✅</span>
            </div>
          </div>

          {/* Active Tables Card */}
          <div className="card">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-gray-600 text-sm font-medium">Active Tables</p>
                <p className="text-3xl font-bold text-blue-600 mt-2">
                  {overview.activeTables || 0}
                </p>
              </div>
              <span className="text-3xl">🍽️</span>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <a href="/tables" className="btn-primary btn-block py-3 text-center">
          Manage Tables
        </a>
        <a href="/menu" className="btn-primary btn-block py-3 text-center">
          Manage Menu
        </a>
        <a href="/orders" className="btn-primary btn-block py-3 text-center">
          View Orders
        </a>
        <a href="/finance" className="btn-primary btn-block py-3 text-center">
          Financial Reports
        </a>
      </div>
    </div>
  );
};

export default DashboardPage;
