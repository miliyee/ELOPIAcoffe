import React, { createContext, useContext, useState, useEffect } from 'react';

export interface FinanceTransaction {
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
  vatRate?: number; // VAT percentage (e.g., 15 for 15%)
  vatAmount?: number; // Calculated VAT amount
  amountBeforeVat?: number; // Amount before VAT
}

interface FinanceContextType {
  transactions: FinanceTransaction[];
  addTransaction: (transaction: Omit<FinanceTransaction, 'id' | 'date'>) => void;
  deleteTransaction: (id: string) => void;
  clearAllTransactions: () => void;
  getTransactionsByType: (type: 'income' | 'expense') => FinanceTransaction[];
  getTotalIncome: () => number;
  getTotalExpense: () => number;
  getNetProfit: () => number;
  getTotalVAT: () => number;
  getIncomeWithoutVAT: () => number;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transactions, setTransactions] = useState<FinanceTransaction[]>(() => {
    try {
      const saved = localStorage.getItem('restaurant-finance-transactions');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Convert date strings back to Date objects
        const transactionsWithDates = parsed.map((t: any) => ({
          ...t,
          date: new Date(t.date),
        }));
        console.log('[FinanceContext] Initialized from localStorage:', transactionsWithDates);
        return transactionsWithDates;
      }
    } catch (error) {
      console.error('[FinanceContext] Error initializing from localStorage:', error);
    }
    console.log('[FinanceContext] Initialized with sample transactions');
    
    // Default sample transactions
    return [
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
      {
        id: 'txn-4',
        date: new Date(Date.now() - 1 * 3600000),
        type: 'income',
        category: 'Food Sales',
        description: 'Order #003 - Table 3',
        amount: 62.75,
        status: 'completed',
      },
    ];
  });

  // Save transactions to localStorage whenever they change
  useEffect(() => {
    console.log('[FinanceContext] Saving to localStorage:', transactions);
    localStorage.setItem('restaurant-finance-transactions', JSON.stringify(transactions));
  }, [transactions]);

  const addTransaction = (transaction: Omit<FinanceTransaction, 'id' | 'date'>) => {
    const newTransaction: FinanceTransaction = {
      ...transaction,
      id: `txn-${Date.now()}`,
      date: new Date(),
    };
    console.log('[FinanceContext] Adding transaction:', newTransaction);
    setTransactions((prev) => [newTransaction, ...prev]); // Add to beginning for most recent first
  };

  const deleteTransaction = (id: string) => {
    console.log('[FinanceContext] Deleting transaction:', id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const clearAllTransactions = () => {
    console.log('[FinanceContext] Clearing all transactions');
    setTransactions([]);
  };

  const getTransactionsByType = (type: 'income' | 'expense') => {
    return transactions.filter((t) => t.type === type);
  };

  const getTotalIncome = () => {
    return transactions
      .filter((t) => t.type === 'income' && t.status === 'completed')
      .reduce((sum, t) => sum + t.amount, 0);
  };

  const getTotalExpense = () => {
    return transactions
      .filter((t) => t.type === 'expense' && t.status === 'completed')
      .reduce((sum, t) => sum + t.amount, 0);
  };

  const getNetProfit = () => {
    return getTotalIncome() - getTotalExpense();
  };

  const getTotalVAT = () => {
    return transactions
      .filter((t) => t.type === 'income' && t.status === 'completed' && t.vatAmount)
      .reduce((sum, t) => sum + (t.vatAmount || 0), 0);
  };

  const getIncomeWithoutVAT = () => {
    return transactions
      .filter((t) => t.type === 'income' && t.status === 'completed')
      .reduce((sum, t) => sum + (t.amountBeforeVat || t.amount), 0);
  };

  const value: FinanceContextType = {
    transactions,
    addTransaction,
    deleteTransaction,
    clearAllTransactions,
    getTransactionsByType,
    getTotalIncome,
    getTotalExpense,
    getNetProfit,
    getTotalVAT,
    getIncomeWithoutVAT,
  };

  return (
    <FinanceContext.Provider value={value}>
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinanceContext = () => {
  const context = useContext(FinanceContext);
  if (context === undefined) {
    throw new Error('useFinanceContext must be used within a FinanceProvider');
  }
  return context;
};
