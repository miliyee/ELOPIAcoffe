import { API_ENDPOINTS } from '../config/api';
import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

export interface DashboardData {
  todayRevenue: number;
  todayExpenses: number;
  todayOrders: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  activeTables: number;
  activeOrders: number;
  pendingWaiterCalls: number;
}

export interface DashboardSummary {
  todaySales: number;
  todayOrders: number;
  activeOrders: number;
  pendingWaiterCalls: number;
  popularItems: Array<{ _id: string; orderCount: number }>;
  orderStatusBreakdown: Record<string, number>;
}

interface DashboardContextType {
  data: DashboardData | null;
  summary: DashboardSummary | null;
  loading: boolean;
  refreshDashboard: () => Promise<void>;
  getNetProfit: () => number;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const DashboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Fetch dashboard data from MongoDB API
  const fetchDashboard = async () => {
    try {
      console.log('🔥 [DashboardContext] Fetching dashboard data from API');
      
      // Fetch both dashboard and summary
      const [dashboardResponse, summaryResponse] = await Promise.all([
        axios.get(API_ENDPOINTS.dashboard),
        axios.get(API_ENDPOINTS.dashboardSummary).catch(() => ({ data: { success: false } }))
      ]);
      
      if (dashboardResponse.data.success) {
        setData(dashboardResponse.data.data);
        console.log('✅ [DashboardContext] Dashboard data loaded from MongoDB');
      }
      
      if (summaryResponse.data.success) {
        setSummary(summaryResponse.data.data);
        console.log('✅ [DashboardContext] Dashboard summary loaded from MongoDB');
      }
    } catch (error) {
      console.error('❌ [DashboardContext] Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load on mount + poll for updates every 10 seconds
  useEffect(() => {
    console.log('🚀 [DashboardContext] Component mounted - fetching from API');
    fetchDashboard();
    
    const interval = setInterval(fetchDashboard, 10000); // 10 seconds for dashboard
    return () => clearInterval(interval);
  }, []);

  const refreshDashboard = async () => {
    setLoading(true);
    await fetchDashboard();
  };

  const getNetProfit = () => {
    if (!data) return 0;
    return data.todayRevenue - data.todayExpenses;
  };

  const value: DashboardContextType = {
    data,
    summary,
    loading,
    refreshDashboard,
    getNetProfit,
  };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboardContext = () => {
  const context = useContext(DashboardContext);
  if (context === undefined) {
    throw new Error('useDashboardContext must be used within a DashboardProvider');
  }
  return context;
};
