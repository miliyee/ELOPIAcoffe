import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  Picker,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useOrderStore } from '../store/orderStore';
import { useFinanceStore } from '../store/financeStore';

export const CashierScreen: React.FC = () => {
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [vat, setVat] = useState('15');
  const [bankName, setBankName] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const orders = useOrderStore((state) => state.orders);
  const completeOrder = useOrderStore((state) => state.completeOrder);
  const addTransaction = useFinanceStore((state) => state.addTransaction);

  const readyOrders = orders.filter((o) => o.status === 'delivered');

  const handleProcessPayment = () => {
    if (!selectedOrder) return;

    const vatAmount = (selectedOrder.totalAmount * parseInt(vat)) / 100;
    const finalAmount = selectedOrder.totalAmount + vatAmount;

    // Complete order
    completeOrder(selectedOrder.id, bankName || 'Cash', parseInt(vat));

    // Create income transaction
    addTransaction({
      type: 'income',
      category: 'Food Sales',
      description: `Payment for Order #${selectedOrder.id.split('-')[1]} - Table ${selectedOrder.tableId.split('-')[1]}`,
      amount: finalAmount,
      status: 'completed',
      bankName: bankName || 'Cash',
    });

    setSelectedOrder(null);
    setBankName('');
    setVat('15');
    setShowPaymentModal(false);
    alert('✓ Payment processed successfully!');
  };

  const PaymentModal: React.FC = () => {
    if (!selectedOrder) return null;

    const baseAmount = selectedOrder.totalAmount;
    const vatAmount = (baseAmount * parseInt(vat)) / 100;
    const finalAmount = baseAmount + vatAmount;

    return (
      <Modal
        visible={showPaymentModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>💳 Process Payment</Text>
              <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
                <Text style={styles.modalCloseBtn}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Order Summary */}
            <View style={styles.orderSummary}>
              <Text style={styles.summaryTitle}>Order Details</Text>
              {selectedOrder.items.map((item: any, idx: number) => (
                <View key={idx} style={styles.summaryItem}>
                  <Text style={styles.summaryItemName}>
                    {item.quantity}x {item.name}
                  </Text>
                  <Text style={styles.summaryItemPrice}>
                    {(item.price * item.quantity).toFixed(2)} ብር
                  </Text>
                </View>
              ))}
            </View>

            {/* VAT Section */}
            <View style={styles.vatSection}>
              <View style={styles.vatHeader}>
                <Text style={styles.vatLabel}>VAT (%)</Text>
                <TouchableOpacity
                  style={styles.vatButton}
                  onPress={() => setVat('15')}
                >
                  <Text style={styles.vatButtonText}>15% (Standard)</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.vatInput}
                value={vat}
                onChangeText={setVat}
                keyboardType="decimal-pad"
                maxLength={3}
              />
              <Text style={styles.vatAmount}>
                VAT Amount: {vatAmount.toFixed(2)} ብር
              </Text>
            </View>

            {/* Bank Selection */}
            <View style={styles.bankSection}>
              <Text style={styles.bankLabel}>Payment Method</Text>
              <Picker
                selectedValue={bankName}
                onValueChange={setBankName}
                style={styles.picker}
              >
                <Picker.Item label="Cash" value="" />
                <Picker.Item label="Dashen Bank" value="Dashen Bank" />
                <Picker.Item label="Commercial Bank" value="Commercial Bank" />
                <Picker.Item label="Abyssinia Bank" value="Abyssinia Bank" />
                <Picker.Item label="Awash Bank" value="Awash Bank" />
              </Picker>
            </View>

            {/* Payment Summary */}
            <LinearGradient
              colors={['#1e40af', '#1e3a8a']}
              style={styles.paymentSummary}
            >
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>Subtotal</Text>
                <Text style={styles.paymentValue}>
                  {baseAmount.toFixed(2)} ብር
                </Text>
              </View>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>VAT ({vat}%)</Text>
                <Text style={styles.paymentValue}>
                  {vatAmount.toFixed(2)} ብር
                </Text>
              </View>
              <View style={styles.paymentDivider} />
              <View style={styles.paymentRow}>
                <Text style={styles.paymentTotal}>Total</Text>
                <Text style={styles.paymentTotalValue}>
                  {finalAmount.toFixed(2)} ብር
                </Text>
              </View>
            </LinearGradient>

            {/* Action Buttons */}
            <TouchableOpacity
              style={styles.processButton}
              onPress={handleProcessPayment}
            >
              <Text style={styles.processButtonText}>Process Payment</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowPaymentModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#1e3c72', '#2a5298']} style={styles.header}>
        <Text style={styles.headerTitle}>💰 Cashier</Text>
        <Text style={styles.headerSubtitle}>Payment Processing</Text>
      </LinearGradient>

      {/* Orders Ready for Payment */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Orders Ready for Payment</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{readyOrders.length}</Text>
            </View>
          </View>

          {readyOrders.length > 0 ? (
            <View style={styles.ordersList}>
              {readyOrders.map((order) => (
                <TouchableOpacity
                  key={order.id}
                  style={styles.orderCard}
                  onPress={() => {
                    setSelectedOrder(order);
                    setShowPaymentModal(true);
                  }}
                >
                  <View style={styles.orderCardHeader}>
                    <Text style={styles.orderCardTable}>
                      Table {order.tableId.split('-')[1]}
                    </Text>
                    <Text style={styles.orderCardTime}>
                      {new Date(order.createdAt).toLocaleTimeString()}
                    </Text>
                  </View>

                  <View style={styles.orderCardItems}>
                    {order.items.slice(0, 2).map((item: any, idx: number) => (
                      <Text key={idx} style={styles.orderCardItem}>
                        • {item.quantity}x {item.name}
                      </Text>
                    ))}
                    {order.items.length > 2 && (
                      <Text style={styles.orderCardMore}>
                        +{order.items.length - 2} more
                      </Text>
                    )}
                  </View>

                  <View style={styles.orderCardFooter}>
                    <Text style={styles.orderCardAmount}>
                      {order.totalAmount.toFixed(2)} ብር
                    </Text>
                    <Text style={styles.orderCardButton}>
                      Process Payment →
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                No orders ready for payment
              </Text>
            </View>
          )}
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Payment Modal */}
      <PaymentModal />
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
  content: {
    flex: 1,
  },
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  badge: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    minWidth: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  ordersList: {
    gap: 12,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderLeftColor: '#3b82f6',
    borderLeftWidth: 4,
  },
  orderCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  orderCardTable: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  orderCardTime: {
    fontSize: 12,
    color: '#6b7280',
  },
  orderCardItems: {
    marginBottom: 12,
    gap: 4,
  },
  orderCardItem: {
    fontSize: 12,
    color: '#4b5563',
  },
  orderCardMore: {
    fontSize: 11,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  orderCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTopWidth: 1,
    paddingTopColor: '#e5e7eb',
  },
  orderCardAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#dc2626',
  },
  orderCardButton: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3b82f6',
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 14,
    color: '#9ca3af',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '95%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  modalCloseBtn: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#6b7280',
  },
  orderSummary: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryItemName: {
    fontSize: 12,
    color: '#4b5563',
  },
  summaryItemPrice: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1f2937',
  },
  vatSection: {
    marginBottom: 16,
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    padding: 12,
  },
  vatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  vatLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400e',
  },
  vatButton: {
    backgroundColor: '#fcd34d',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  vatButtonText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#78350f',
  },
  vatInput: {
    borderWidth: 1,
    borderColor: '#f59e0b',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  vatAmount: {
    fontSize: 12,
    color: '#92400e',
    fontWeight: '500',
  },
  bankSection: {
    marginBottom: 16,
  },
  bankLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  picker: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    marginBottom: 12,
  },
  paymentSummary: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  paymentLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  paymentValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  paymentDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginVertical: 8,
  },
  paymentTotal: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  paymentTotalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fbbf24',
  },
  processButton: {
    backgroundColor: '#10b981',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  processButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: '#e5e7eb',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '600',
  },
});
