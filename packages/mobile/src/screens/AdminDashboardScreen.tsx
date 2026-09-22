import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useOrderStore } from '../store/orderStore';
import { useFinanceStore } from '../store/financeStore';

const { width } = Dimensions.get('window');

export const AdminDashboardScreen: React.FC = () => {
  const orders = useOrderStore((state) => state.orders);
  const getTotalIncome = useFinanceStore((state) => state.getTotalIncome);
  const getTotalExpense = useFinanceStore((state) => state.getTotalExpense);
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalIncome: 0,
    totalExpense: 0,
    completedOrders: 0,
    pendingOrders: 0,
  });

  useEffect(() => {
    updateStats();
  }, [orders]);

  const updateStats = () => {
    const income = getTotalIncome();
    const expense = getTotalExpense();
    setStats({
      totalOrders: orders.length,
      totalIncome: income,
      totalExpense: expense,
      completedOrders: orders.filter((o) => o.status === 'paid').length,
      pendingOrders: orders.filter((o) => o.status === 'pending').length,
    });
  };

  const KPICard: React.FC<{ title: string; value: string | number; color: string; icon?: string }> = ({
    title,
    value,
    color,
    icon,
  }) => (
    <LinearGradient colors={[color, color + 'cc']} style={styles.kpiCard}>
      <Text style={styles.kpiTitle}>{title}</Text>
      <Text style={styles.kpiValue}>{value}</Text>
    </LinearGradient>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <LinearGradient colors={['#1e3c72', '#2a5298']} style={styles.header}>
        <Text style={styles.headerTitle}>📊 Admin Dashboard</Text>
        <Text style={styles.headerSubtitle}>Real-time Analytics & Insights</Text>
      </LinearGradient>

      {/* KPI Cards Grid */}
      <View style={styles.kpiGrid}>
        <KPICard
          title="Total Orders"
          value={stats.totalOrders}
          color="#3b82f6"
          icon="📦"
        />
        <KPICard
          title="Total Income"
          value={`${stats.totalIncome.toFixed(0)} ብር`}
          color="#10b981"
          icon="💰"
        />
      </View>

      <View style={styles.kpiGrid}>
        <KPICard
          title="Total Expenses"
          value={`${stats.totalExpense.toFixed(0)} ብር`}
          color="#f59e0b"
          icon="💸"
        />
        <KPICard
          title="Net Profit"
          value={`${(stats.totalIncome - stats.totalExpense).toFixed(0)} ብር`}
          color="#8b5cf6"
          icon="📈"
        />
      </View>

      {/* Summary Box */}
      <LinearGradient
        colors={['#1f2937', '#374151']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.summaryBox}
      >
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Completed Orders</Text>
          <Text style={styles.summaryValue}>{stats.completedOrders}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Pending Orders</Text>
          <Text style={styles.summaryValue}>{stats.pendingOrders}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Avg Order Value</Text>
          <Text style={styles.summaryValue}>
            {stats.totalOrders > 0 ? (stats.totalIncome / stats.totalOrders).toFixed(0) : 0} ብር
          </Text>
        </View>
      </LinearGradient>

      {/* Quick Stats */}
      <View style={styles.quickStats}>
        <Text style={styles.quickStatsTitle}>Order Status Distribution</Text>
        <View style={styles.statusBreakdown}>
          {['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'paid'].map((status) => {
            const count = orders.filter((o) => o.status === status as any).length;
            const percentage = stats.totalOrders > 0 ? (count / stats.totalOrders) * 100 : 0;
            return (
              <View key={status} style={styles.statusItem}>
                <View style={styles.statusRow}>
                  <Text style={styles.statusLabel}>{status.toUpperCase()}</Text>
                  <Text style={styles.statusCount}>{count}</Text>
                </View>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${percentage}%`,
                        backgroundColor: getStatusColor(status),
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Bottom Spacing */}
      <View style={{ height: 30 }} />
    </ScrollView>
  );
};

function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: '#ef4444',
    confirmed: '#f59e0b',
    preparing: '#3b82f6',
    ready: '#8b5cf6',
    delivered: '#10b981',
    paid: '#06b6d4',
  };
  return colors[status] || '#6b7280';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 24,
    paddingTop: 40,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#e0e0e0',
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  kpiCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    minHeight: 100,
    justifyContent: 'space-between',
  },
  kpiTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8,
  },
  summaryBox: {
    marginHorizontal: 16,
    marginVertical: 16,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#4b5563',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  summaryLabel: {
    fontSize: 13,
    color: '#d1d5db',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#4b5563',
  },
  quickStats: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  quickStatsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  statusBreakdown: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  statusItem: {
    gap: 6,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4b5563',
    textTransform: 'uppercase',
  },
  statusCount: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  progressBar: {
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
