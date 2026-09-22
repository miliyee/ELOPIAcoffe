import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useOrderStore } from '../store/orderStore';

type TabType = 'active' | 'ready' | 'completed';

export const KitchenScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('active');
  const orders = useOrderStore((state) => state.orders);
  const updateOrderStatus = useOrderStore((state) => state.updateOrderStatus);

  const getOrdersByTab = () => {
    switch (activeTab) {
      case 'active':
        return orders.filter((o) => ['pending', 'confirmed', 'preparing'].includes(o.status));
      case 'ready':
        return orders.filter((o) => o.status === 'ready');
      case 'completed':
        return orders.filter((o) => o.status === 'delivered');
      default:
        return [];
    }
  };

  const handleStatusUpdate = (orderId: string, newStatus: string) => {
    const statusMap: Record<string, any> = {
      pending: 'confirmed',
      confirmed: 'preparing',
      preparing: 'ready',
      ready: 'delivered',
    };
    if (statusMap[newStatus]) {
      updateOrderStatus(orderId, statusMap[newStatus]);
    }
  };

  const TabButton: React.FC<{ label: string; value: TabType; count: number }> = ({
    label,
    value,
    count,
  }) => (
    <TouchableOpacity
      style={[styles.tabButton, activeTab === value && styles.tabButtonActive]}
      onPress={() => setActiveTab(value)}
    >
      <Text
        style={[styles.tabButtonText, activeTab === value && styles.tabButtonTextActive]}
      >
        {label}
      </Text>
      {count > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const OrderCard: React.FC<{ order: any }> = ({ order }) => {
    const statusColor = getStatusColor(order.status);

    return (
      <LinearGradient
        colors={[statusColor + '15', '#fff']}
        style={[styles.orderCard, { borderLeftColor: statusColor, borderLeftWidth: 4 }]}
      >
        <View style={styles.orderHeader}>
          <Text style={styles.orderNumber}>Table {order.tableId.split('-')[1]}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
            <Text style={styles.statusText}>{order.status.toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.itemsContainer}>
          {order.items.map((item: any, idx: number) => (
            <View key={idx} style={styles.itemRow}>
              <Text style={styles.itemQty}>{item.quantity}x</Text>
              <Text style={styles.itemName}>{item.name}</Text>
              {item.notes && <Text style={styles.itemNotes}>Note: {item.notes}</Text>}
            </View>
          ))}
        </View>

        {activeTab === 'active' && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: statusColor }]}
            onPress={() => handleStatusUpdate(order.id, order.status)}
          >
            <Text style={styles.actionButtonText}>
              Mark as {getNextStatus(order.status)}
            </Text>
          </TouchableOpacity>
        )}

        {activeTab === 'ready' && (
          <TouchableOpacity
            style={styles.deliverButton}
            onPress={() => handleStatusUpdate(order.id, 'ready')}
          >
            <Text style={styles.deliverButtonText}>✓ Delivered</Text>
          </TouchableOpacity>
        )}
      </LinearGradient>
    );
  };

  const displayOrders = getOrdersByTab();

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#1e3c72', '#2a5298']} style={styles.header}>
        <Text style={styles.headerTitle}>🍽️ Kitchen Display</Text>
        <Text style={styles.headerSubtitle}>Real-time Order Management</Text>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TabButton
          label="Active"
          value="active"
          count={orders.filter((o) => ['pending', 'confirmed', 'preparing'].includes(o.status))
            .length}
        />
        <TabButton
          label="Ready"
          value="ready"
          count={orders.filter((o) => o.status === 'ready').length}
        />
        <TabButton
          label="Completed"
          value="completed"
          count={orders.filter((o) => o.status === 'delivered').length}
        />
      </View>

      {/* Orders List */}
      {displayOrders.length > 0 ? (
        <ScrollView
          style={styles.ordersContainer}
          showsVerticalScrollIndicator={false}
        >
          {displayOrders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
          <View style={{ height: 20 }} />
        </ScrollView>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateTitle}>No Orders</Text>
          <Text style={styles.emptyStateSubtitle}>No {activeTab} orders right now</Text>
        </View>
      )}
    </View>
  );
};

function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: '#ef4444',
    confirmed: '#f59e0b',
    preparing: '#3b82f6',
    ready: '#8b5cf6',
    delivered: '#10b981',
  };
  return colors[status] || '#6b7280';
}

function getNextStatus(status: string): string {
  const map: Record<string, string> = {
    pending: 'Confirmed',
    confirmed: 'Preparing',
    preparing: 'Ready',
    ready: 'Delivered',
  };
  return map[status] || 'Next';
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
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabButtonActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  tabButtonTextActive: {
    color: '#fff',
  },
  badge: {
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  ordersContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  orderCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#fff',
  },
  itemsContainer: {
    marginBottom: 12,
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  itemQty: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#3b82f6',
    minWidth: 25,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  itemNotes: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  actionButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  deliverButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#10b981',
    alignItems: 'center',
  },
  deliverButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#6b7280',
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: '#9ca3af',
  },
});
