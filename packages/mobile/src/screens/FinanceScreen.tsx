import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFinanceStore } from '../store/financeStore';

type FilterType = 'all' | 'income' | 'expense';

export const FinanceScreen: React.FC = () => {
  const [filterType, setFilterType] = useState<FilterType>('all');
  const transactions = useFinanceStore((state) => state.transactions);
  const getTotalIncome = useFinanceStore((state) => state.getTotalIncome);
  const getTotalExpense = useFinanceStore((state) => state.getTotalExpense);

  const getFilteredTransactions = () => {
    if (filterType === 'all') return transactions;
    return transactions.filter((t) => t.type === filterType);
  };

  const totalIncome = getTotalIncome();
  const totalExpense = getTotalExpense();
  const netProfit = totalIncome - totalExpense;
  const filteredTransactions = getFilteredTransactions();

  const FilterButton: React.FC<{ label: string; value: FilterType }> = ({ label, value }) => (
    <TouchableOpacity
      style={[styles.filterButton, filterType === value && styles.filterButtonActive]}
      onPress={() => setFilterType(value)}
    >
      <Text
        style={[
          styles.filterButtonText,
          filterType === value && styles.filterButtonTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const TransactionItem: React.FC<{ transaction: any }> = ({ transaction }) => (
    <View
      style={[
        styles.transactionRow,
        transaction.type === 'income' ? styles.incomeRow : styles.expenseRow,
      ]}
    >
      <View style={styles.transactionLeft}>
        <Text style={styles.transactionCategory}>{transaction.category}</Text>
        <Text style={styles.transactionDesc}>{transaction.description}</Text>
        <Text style={styles.transactionDate}>
          {new Date(transaction.date).toLocaleDateString()} {new Date(transaction.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      <View style={styles.transactionRight}>
        <Text
          style={[
            styles.transactionAmount,
            transaction.type === 'income' ? styles.amountIncome : styles.amountExpense,
          ]}
        >
          {transaction.type === 'income' ? '+' : '-'}
          {transaction.amount.toFixed(2)} ብር
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#1e3c72', '#2a5298']} style={styles.header}>
        <Text style={styles.headerTitle}>💰 Finance Dashboard</Text>
        <Text style={styles.headerSubtitle}>Income & Expense Tracking</Text>
      </LinearGradient>

      {/* KPI Cards */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.kpiGrid}>
          <LinearGradient
            colors={['#10b981', '#059669']}
            style={styles.kpiCard}
          >
            <Text style={styles.kpiLabel}>Total Income</Text>
            <Text style={styles.kpiValue}>{totalIncome.toFixed(0)} ብር</Text>
          </LinearGradient>

          <LinearGradient
            colors={['#f59e0b', '#d97706']}
            style={styles.kpiCard}
          >
            <Text style={styles.kpiLabel}>Total Expenses</Text>
            <Text style={styles.kpiValue}>{totalExpense.toFixed(0)} ብር</Text>
          </LinearGradient>
        </View>

        <View style={styles.kpiGrid}>
          <LinearGradient
            colors={['#8b5cf6', '#7c3aed']}
            style={styles.kpiCard}
          >
            <Text style={styles.kpiLabel}>Net Profit</Text>
            <Text style={styles.kpiValue}>{netProfit.toFixed(0)} ብር</Text>
          </LinearGradient>

          <LinearGradient
            colors={['#3b82f6', '#2563eb']}
            style={styles.kpiCard}
          >
            <Text style={styles.kpiLabel}>Profit Margin</Text>
            <Text style={styles.kpiValue}>
              {totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : 0}%
            </Text>
          </LinearGradient>
        </View>

        {/* Dark Summary Box */}
        <LinearGradient
          colors={['#1f2937', '#374151']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.summaryBox}
        >
          <View style={styles.summarySection}>
            <Text style={styles.summaryLabel}>Today's Summary</Text>
            <View style={styles.summaryGrid}>
              <View>
                <Text style={styles.summarySmallLabel}>Total Transactions</Text>
                <Text style={styles.summaryNumber}>{transactions.length}</Text>
              </View>
              <View>
                <Text style={styles.summarySmallLabel}>Income Transactions</Text>
                <Text style={styles.summaryNumber}>
                  {transactions.filter((t) => t.type === 'income').length}
                </Text>
              </View>
              <View>
                <Text style={styles.summarySmallLabel}>Expense Transactions</Text>
                <Text style={styles.summaryNumber}>
                  {transactions.filter((t) => t.type === 'expense').length}
                </Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {/* Filter Buttons */}
        <View style={styles.filterContainer}>
          <FilterButton label="All" value="all" />
          <FilterButton label="Income" value="income" />
          <FilterButton label="Expenses" value="expense" />
        </View>

        {/* Transactions List */}
        <View style={styles.transactionsHeader}>
          <Text style={styles.transactionsTitle}>Transaction History</Text>
          <Text style={styles.transactionsCount}>
            {filteredTransactions.length} transactions
          </Text>
        </View>

        {filteredTransactions.length > 0 ? (
          <View style={styles.transactionsList}>
            {filteredTransactions.map((transaction) => (
              <TransactionItem key={transaction.id} transaction={transaction} />
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No transactions yet</Text>
          </View>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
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
  summarySection: {
    gap: 12,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
    textTransform: 'uppercase',
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  summarySmallLabel: {
    fontSize: 11,
    color: '#d1d5db',
    fontWeight: '500',
    marginBottom: 4,
  },
  summaryNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  filterButtonTextActive: {
    color: '#fff',
  },
  transactionsHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  transactionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  transactionsCount: {
    fontSize: 12,
    color: '#6b7280',
  },
  transactionsList: {
    paddingHorizontal: 16,
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 8,
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  incomeRow: {
    borderLeftColor: '#10b981',
    borderLeftWidth: 4,
  },
  expenseRow: {
    borderLeftColor: '#f59e0b',
    borderLeftWidth: 4,
  },
  transactionLeft: {
    flex: 1,
    gap: 4,
  },
  transactionCategory: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1f2937',
    textTransform: 'uppercase',
  },
  transactionDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: '#4b5563',
  },
  transactionDate: {
    fontSize: 11,
    color: '#9ca3af',
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  amountIncome: {
    color: '#10b981',
  },
  amountExpense: {
    color: '#f59e0b',
  },
  emptyState: {
    paddingHorizontal: 16,
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 14,
    color: '#9ca3af',
  },
});
