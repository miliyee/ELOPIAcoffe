import React, { useState } from 'react';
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

const { width } = Dimensions.get('window');
const COLUMNS = 3;
const TABLE_SIZE = (width - 50) / COLUMNS;

export const TablesScreen: React.FC = () => {
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const orders = useOrderStore((state) => state.orders);

  const tables = Array.from({ length: 12 }, (_, i) => `table-${i + 1}`);

  const getTableStatus = (tableId: string) => {
    const order = orders.find((o) => o.tableId === tableId);
    if (!order) return 'available';
    if (order.status === 'paid') return 'available';
    return order.status;
  };

  const getStatusColor = (status: string): string => {
    const colors: Record<string, string> = {
      available: '#10b981',
      pending: '#ef4444',
      confirmed: '#f59e0b',
      preparing: '#3b82f6',
      ready: '#8b5cf6',
      delivered: '#06b6d4',
    };
    return colors[status] || '#6b7280';
  };

  const TableCard: React.FC<{ tableId: string }> = ({ tableId }) => {
    const status = getTableStatus(tableId);
    const tableOrder = orders.find((o) => o.tableId === tableId);
    const tableNumber = tableId.split('-')[1];

    return (
      <TouchableOpacity
        style={[styles.tableCard, { width: TABLE_SIZE, height: TABLE_SIZE }]}
        onPress={() => setSelectedTable(tableId)}
      >
        <LinearGradient
          colors={[getStatusColor(status) + '20', getStatusColor(status) + '05']}
          style={styles.tableGradient}
        >
          <View
            style={[
              styles.statusIndicator,
              { backgroundColor: getStatusColor(status) },
            ]}
          />
          <Text style={styles.tableNumber}>Table {tableNumber}</Text>
          <Text style={styles.tableStatus}>{status}</Text>
          {tableOrder && (
            <Text style={styles.tableItems}>{tableOrder.items.length} items</Text>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#1e3c72', '#2a5298']} style={styles.header}>
        <Text style={styles.headerTitle}>🪑 Tables</Text>
        <Text style={styles.headerSubtitle}>Table Management</Text>
      </LinearGradient>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
          <Text style={styles.legendText}>Available</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
          <Text style={styles.legendText}>Pending</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} />
          <Text style={styles.legendText}>Confirmed</Text>
        </View>
      </View>

      {/* Tables Grid */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.tablesGrid}>
          {tables.map((tableId) => (
            <TableCard key={tableId} tableId={tableId} />
          ))}
        </View>
      </ScrollView>

      {/* Summary */}
      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total Tables</Text>
          <Text style={styles.summaryValue}>{tables.length}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Occupied</Text>
          <Text style={styles.summaryValue}>
            {orders.filter((o) => o.status !== 'paid').length}
          </Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Available</Text>
          <Text style={styles.summaryValue}>
            {tables.length - orders.filter((o) => o.status !== 'paid').length}
          </Text>
        </View>
      </View>
    </View>
  );
};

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
  legend: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    backgroundColor: '#fff',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    color: '#6b7280',
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  tablesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    gap: 8,
  },
  tableCard: {
    borderRadius: 12,
    marginBottom: 8,
    overflow: 'hidden',
  },
  tableGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    position: 'absolute',
    top: 8,
    right: 8,
  },
  tableNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  tableStatus: {
    fontSize: 11,
    color: '#6b7280',
    textTransform: 'capitalize',
    marginBottom: 4,
  },
  tableItems: {
    fontSize: 10,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  summary: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 11,
    color: '#6b7280',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 2,
  },
});
