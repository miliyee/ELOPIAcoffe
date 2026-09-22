import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Transaction {
  id: string;
  date: Date;
  type: 'income' | 'expense';
  category: string;
  description: string;
  amount: number;
  status: 'completed' | 'pending' | 'failed';
  orderId?: string;
  bankName?: string;
  transactionRef?: string;
}

interface FinanceState {
  transactions: Transaction[];
  addTransaction: (transaction: Omit<Transaction, 'id' | 'date'>) => void;
  deleteTransaction: (id: string) => void;
  getTransactionsByType: (type: 'income' | 'expense') => Transaction[];
  getTotalIncome: () => number;
  getTotalExpense: () => number;
  getNetProfit: () => number;
  loadTransactions: () => Promise<void>;
}

const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: 'txn-1',
    date: new Date(Date.now() - 2 * 60000),
    type: 'income',
    category: 'Food Sales',
    description: 'Order #001 - Table 5',
    amount: 45.99,
    status: 'completed',
  },
  {
    id: 'txn-2',
    date: new Date(Date.now() - 15 * 60000),
    type: 'income',
    category: 'Beverage Sales',
    description: 'Order #002 - Table 8',
    amount: 28.50,
    status: 'completed',
  },
  {
    id: 'txn-3',
    date: new Date(Date.now() - 45 * 60000),
    type: 'expense',
    category: 'Supplies',
    description: 'Kitchen supplies purchase',
    amount: 120.00,
    status: 'completed',
  },
];

export const useFinanceStore = create<FinanceState>()((set, get) => ({
  transactions: SAMPLE_TRANSACTIONS,

  addTransaction: (transaction) => {
    const newTransaction: Transaction = {
      id: `txn-${Date.now()}`,
      date: new Date(),
      ...transaction,
    };

    set((state) => {
      const updated = [...state.transactions, newTransaction];
      AsyncStorage.setItem('finance-transactions', JSON.stringify(updated));
      return { transactions: updated };
    });
  },

  deleteTransaction: (id: string) => {
    set((state) => {
      const updated = state.transactions.filter((t) => t.id !== id);
      AsyncStorage.setItem('finance-transactions', JSON.stringify(updated));
      return { transactions: updated };
    });
  },

  getTransactionsByType: (type: 'income' | 'expense') => {
    return get().transactions.filter((t) => t.type === type);
  },

  getTotalIncome: () => {
    return get()
      .transactions.filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
  },

  getTotalExpense: () => {
    return get()
      .transactions.filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
  },

  getNetProfit: () => {
    const state = get();
    return state.getTotalIncome() - state.getTotalExpense();
  },

  loadTransactions: async () => {
    try {
      const stored = await AsyncStorage.getItem('finance-transactions');
      if (stored) {
        const transactions = JSON.parse(stored).map((t: any) => ({
          ...t,
          date: new Date(t.date),
        }));
        set({ transactions });
      }
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  },
}));
