import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Picker,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFinanceStore } from '../store/financeStore';

export const ExpenseScreen: React.FC = () => {
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState('Supplies');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');

  const transactions = useFinanceStore((state) => state.transactions);
  const addTransaction = useFinanceStore((state) => state.addTransaction);
  const deleteTransaction = useFinanceStore((state) => state.deleteTransaction);

  const expenses = transactions.filter((t) => t.type === 'expense');
  const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);
  const averageExpense = expenses.length > 0 ? totalExpenses / expenses.length : 0;

  const handleAddExpense = () => {
    if (!description || !amount) {
      alert('Please fill in all fields');
      return;
    }

    addTransaction({
      type: 'expense',
      category,
      description,
      amount: parseFloat(amount),
      status: 'completed',
    });

    setCategory('Supplies');
    setDescription('');
    setAmount('');
    setShowForm(false);
    alert('✓ Expense added successfully!');
  };

  const categories = [
    'Supplies',
    'Utilities',
    'Rent',
    'Staff',
    'Maintenance',
    'Equipment',
    'Marketing',
    'Transportation',
    'Other',
  ];

  const getCategoryColor = (cat: string): string => {
    const colors: Record<string, string> = {
      Supplies: '#ea580c',
      Utilities: '#eab308',
      Rent: '#ef4444',
      Staff: '#ec4899',
      Maintenance: '#a855f7',
      Equipment: '#3b82f6',
      Marketing: '#10b981',
      Transportation: '#6366f1',
      Other: '#6b7280',
    };
    return colors[cat] || '#6b7280';
  };

  const expensesByCategory = categories
    .map((cat) => ({
      category: cat,
      total: expenses
        .filter((e) => e.category === cat)
        .reduce((sum, e) => sum + e.amount, 0),
      count: expenses.filter((e) => e.category === cat).length,
    }))
    .filter((item) => item.count > 0);

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#1e3c72', '#2a5298']} style={styles.header}>
        <Text style={styles.headerTitle}>📊 Expense Tracking</Text>
        <Text style={styles.headerSubtitle}>Monitor & Manage Expenses</Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* KPI Cards */}
        <View style={styles.kpiGrid}>
          <LinearGradient colors={['#dc2626', '#991b1b']} style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Total Expenses</Text>
            <Text style={styles.kpiValue}>{totalExpenses.toFixed(0)} ብር</Text>
          </LinearGradient>

          <LinearGradient colors={['#f59e0b', '#b45309']} style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Total Entries</Text>
            <Text style={styles.kpiValue}>{expenses.length}</Text>
          </LinearGradient>
        </View>

        <View style={styles.kpiGrid}>
          <LinearGradient colors={['#a855f7', '#7c3aed']} style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Avg Expense</Text>
            <Text style={styles.kpiValue}>{averageExpense.toFixed(0)} ብር</Text>
          </LinearGradient>

          <LinearGradient colors={['#8b5cf6', '#6d28d9']} style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Categories</Text>
            <Text style={styles.kpiValue}>{expensesByCategory.length}</Text>
          </LinearGradient>
        </View>

        {/* Dark Summary Box */}
        <LinearGradient
          colors={['#1f2937', '#374151']}
          style={styles.summaryBox}
        >
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Highest Category</Text>
            <Text style={styles.summaryValue}>
              {expensesByCategory.length > 0
                ? expensesByCategory.reduce((max, cat) =>
                    cat.total > max.total ? cat : max
                  ).category
                : 'N/A'}
            </Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Spent</Text>
            <Text style={styles.summaryValue}>
              {totalExpenses.toFixed(0)} ብር
            </Text>
          </View>
        </LinearGradient>

        {/* Add Expense Button */}
        {!showForm && (
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowForm(true)}
          >
            <Text style={styles.addButtonText}>+ Add New Expense</Text>
          </TouchableOpacity>
        )}

        {/* Category Breakdown */}
        {expensesByCategory.length > 0 && (
          <View style={styles.categorySection}>
            <Text style={styles.categorySectionTitle}>Category Breakdown</Text>
            <View style={styles.categoryGrid}>
              {expensesByCategory.map((item) => (
                <View key={item.category} style={styles.categoryCard}>
                  <View
                    style={[
                      styles.categoryBadge,
                      { backgroundColor: getCategoryColor(item.category) + '20' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryBadgeText,
                        { color: getCategoryColor(item.category) },
                      ]}
                    >
                      {item.category}
                    </Text>
                  </View>
                  <Text style={styles.categoryCount}>{item.count}</Text>
                  <Text style={styles.categoryTotal}>
                    {item.total.toFixed(0)} ብር
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Expense List */}
        <View style={styles.expenseListSection}>
          <Text style={styles.expenseListTitle}>Expense History</Text>
          {expenses.length > 0 ? (
            <View style={styles.expenseTable}>
              {expenses.map((expense) => (
                <View key={expense.id} style={styles.expenseRow}>
                  <View style={styles.expenseLeft}>
                    <Text style={styles.expenseCategory}>
                      {expense.category}
                    </Text>
                    <Text style={styles.expenseDesc}>
                      {expense.description}
                    </Text>
                    <Text style={styles.expenseDate}>
                      {new Date(expense.date).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={styles.expenseRight}>
                    <Text style={styles.expenseAmount}>
                      -{expense.amount.toFixed(2)} ብር
                    </Text>
                    <TouchableOpacity
                      onPress={() => deleteTransaction(expense.id)}
                    >
                      <Text style={styles.deleteBtn}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No expenses yet</Text>
            </View>
          )}
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Add Expense Modal */}
      <Modal
        visible={showForm}
        transparent
        animationType="slide"
        onRequestClose={() => setShowForm(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Expense</Text>
              <TouchableOpacity
                onPress={() => setShowForm(false)}
              >
                <Text style={styles.modalCloseBtn}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Category</Text>
            <Picker
              selectedValue={category}
              onValueChange={setCategory}
              style={styles.picker}
            >
              {categories.map((cat) => (
                <Picker.Item key={cat} label={cat} value={cat} />
              ))}
            </Picker>

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter description"
              value={description}
              onChangeText={setDescription}
            />

            <Text style={styles.label}>Amount (ብር)</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleAddExpense}
            >
              <Text style={styles.saveButtonText}>Save Expense</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowForm(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8,
  },
  summaryBox: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#4b5563',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#d1d5db',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#4b5563',
    marginVertical: 8,
  },
  addButton: {
    marginHorizontal: 16,
    marginVertical: 12,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#dc2626',
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  categorySection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  categorySectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginBottom: 8,
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  categoryCount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  categoryTotal: {
    fontSize: 12,
    color: '#6b7280',
  },
  expenseListSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  expenseListTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  expenseTable: {
    backgroundColor: '#fff',
    borderRadius: 8,
  },
  expenseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  expenseLeft: {
    flex: 1,
  },
  expenseCategory: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
  },
  expenseDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1f2937',
    marginTop: 2,
  },
  expenseDate: {
    fontSize: 10,
    color: '#9ca3af',
    marginTop: 2,
  },
  expenseRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  expenseAmount: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#dc2626',
  },
  deleteBtn: {
    fontSize: 10,
    color: '#ef4444',
    fontWeight: '600',
  },
  emptyState: {
    paddingVertical: 30,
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
    padding: 24,
    maxHeight: '80%',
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
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1f2937',
    marginTop: 12,
    marginBottom: 6,
  },
  picker: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  saveButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  saveButtonText: {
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
    fontWeight: 'bold',
  },
});
