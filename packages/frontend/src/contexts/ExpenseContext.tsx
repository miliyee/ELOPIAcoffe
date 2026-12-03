import { API_ENDPOINTS } from '../config/api';
import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

export interface Expense {
  id: string;
  category: 'Supplies' | 'Utilities' | 'Rent' | 'Staff' | 'Maintenance' | 'Equipment' | 'Marketing' | 'Transportation' | 'Other';
  description: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  approvedBy?: string;
  approvedAt?: Date;
  receipt?: string;
  notes?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ExpenseContextType {
  expenses: Expense[];
  loading: boolean;
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateExpense: (id: string, updates: Partial<Expense>) => Promise<void>;
  approveExpense: (id: string, approvedBy: string) => Promise<void>;
  rejectExpense: (id: string) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  clearAllExpenses: () => Promise<void>;
  getExpensesByCategory: (category: string) => Expense[];
  getExpensesByStatus: (status: string) => Expense[];
  getTotalExpenses: () => number;
  getTotalApproved: () => number;
}

const ExpenseContext = createContext<ExpenseContextType | undefined>(undefined);

export const ExpenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Fetch expenses from MongoDB API
  const fetchExpenses = async () => {
    try {
      console.log('🔥 [ExpenseContext] Fetching expenses from API');
      const response = await axios.get(API_ENDPOINTS.expenses);
      
      if (response.data.success) {
        const fetchedExpenses = response.data.data || [];
        // Convert date strings to Date objects
        const expensesWithDates = fetchedExpenses.map((e: any) => ({
          ...e,
          id: e.id || e._id,
          createdAt: new Date(e.createdAt),
          updatedAt: new Date(e.updatedAt),
          approvedAt: e.approvedAt ? new Date(e.approvedAt) : undefined,
        }));
        console.log('✅ [ExpenseContext] Loaded from MongoDB:', expensesWithDates.length, 'expenses');
        setExpenses(expensesWithDates);
      }
    } catch (error) {
      console.error('❌ [ExpenseContext] Error fetching expenses:', error);
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  };

  // Load on mount + poll for updates every 5 seconds
  useEffect(() => {
    console.log('🚀 [ExpenseContext] Component mounted - fetching from API');
    fetchExpenses();
    
    // Smart polling: 20s active, 120s when hidden
    let interval: NodeJS.Timeout;
    let isTabVisible = true;
    
    const startPolling = () => {
      const pollInterval = isTabVisible ? 30000 : 180000; // 30s / 3min (optimized)
      interval = setInterval(fetchExpenses, pollInterval);
    };
    
    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      clearInterval(interval);
      if (isTabVisible) fetchExpenses();
      startPolling();
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    startPolling();
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const addExpense = async (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      console.log('🔥 [ExpenseContext] Adding expense via API:', expense);
      const response = await axios.post(API_ENDPOINTS.expenses, {
        ...expense,
        id: `exp-${Date.now()}`,
      });
      
      if (response.data.success) {
        console.log('✅ [ExpenseContext] Expense added, refreshing...');
        await fetchExpenses();
      }
    } catch (error) {
      console.error('❌ [ExpenseContext] Error adding expense:', error);
      alert('Failed to add expense. Please check your connection.');
    }
  };

  const updateExpense = async (id: string, updates: Partial<Expense>) => {
    try {
      console.log('🔥 [ExpenseContext] Updating expense via API:', id, updates);
      const response = await axios.put(API_ENDPOINTS.expenseById(id), updates);
      
      if (response.data.success) {
        console.log('✅ [ExpenseContext] Expense updated, refreshing...');
        await fetchExpenses();
      }
    } catch (error) {
      console.error('❌ [ExpenseContext] Error updating expense:', error);
      alert('Failed to update expense. Please check your connection.');
    }
  };

  const approveExpense = async (id: string, approvedBy: string) => {
    try {
      console.log('🔥 [ExpenseContext] Approving expense via API:', id);
      const response = await axios.put(API_ENDPOINTS.expenseApprove(id), { approvedBy });
      
      if (response.data.success) {
        console.log('✅ [ExpenseContext] Expense approved, refreshing...');
        await fetchExpenses();
      }
    } catch (error) {
      console.error('❌ [ExpenseContext] Error approving expense:', error);
      alert('Failed to approve expense. Please check your connection.');
    }
  };

  const rejectExpense = async (id: string) => {
    try {
      console.log('🔥 [ExpenseContext] Rejecting expense via API:', id);
      const response = await axios.put(API_ENDPOINTS.expenseReject(id));
      
      if (response.data.success) {
        console.log('✅ [ExpenseContext] Expense rejected, refreshing...');
        await fetchExpenses();
      }
    } catch (error) {
      console.error('❌ [ExpenseContext] Error rejecting expense:', error);
      alert('Failed to reject expense. Please check your connection.');
    }
  };

  const deleteExpense = async (id: string) => {
    try {
      console.log('🔥 [ExpenseContext] Deleting expense via API:', id);
      const response = await axios.delete(API_ENDPOINTS.expenseById(id));
      
      if (response.data.success) {
        console.log('✅ [ExpenseContext] Expense deleted, refreshing...');
        await fetchExpenses();
      }
    } catch (error) {
      console.error('❌ [ExpenseContext] Error deleting expense:', error);
      alert('Failed to delete expense. Please check your connection.');
    }
  };

  const clearAllExpenses = async () => {
    try {
      console.log('🔥🔥🔥 [ExpenseContext] ULTRA AGGRESSIVE CLEAR ALL - Deleting ALL expenses individually');
      console.log(`📊 [ExpenseContext] Total expenses to delete: ${expenses.length}`);
      
      let successCount = 0;
      let failCount = 0;
      
      for (const expense of expenses) {
        try {
          const id = expense.id || (expense as any)._id;
          console.log(`🗑️ [ExpenseContext] Deleting expense ${successCount + 1}/${expenses.length}: ${id}`);
          
          const response = await axios.delete(API_ENDPOINTS.expenseById(id));
          
          if (response.data.success) {
            successCount++;
            console.log(`✅ [ExpenseContext] Expense ${id} deleted (${successCount}/${expenses.length})`);
          } else {
            failCount++;
          }
        } catch (err) {
          failCount++;
          console.error(`❌ [ExpenseContext] Error deleting expense:`, err);
        }
      }
      
      console.log(`🎉 [ExpenseContext] CLEAR COMPLETE! Success: ${successCount}, Failed: ${failCount}`);
      await fetchExpenses();
    } catch (error) {
      console.error('❌ [ExpenseContext] CRITICAL ERROR in clearAllExpenses:', error);
      throw error;
    }
  };

  const getExpensesByCategory = (category: string) => {
    return expenses.filter((e) => e.category === category);
  };

  const getExpensesByStatus = (status: string) => {
    return expenses.filter((e) => e.status === status);
  };

  const getTotalExpenses = () => {
    return expenses
      .filter((e) => e.status === 'approved' || e.status === 'completed')
      .reduce((sum, e) => sum + e.amount, 0);
  };

  const getTotalApproved = () => {
    return expenses
      .filter((e) => e.status === 'approved')
      .reduce((sum, e) => sum + e.amount, 0);
  };

  const value: ExpenseContextType = {
    expenses,
    loading,
    addExpense,
    updateExpense,
    approveExpense,
    rejectExpense,
    deleteExpense,
    clearAllExpenses,
    getExpensesByCategory,
    getExpensesByStatus,
    getTotalExpenses,
    getTotalApproved,
  };

  return (
    <ExpenseContext.Provider value={value}>
      {children}
    </ExpenseContext.Provider>
  );
};

export const useExpenseContext = () => {
  const context = useContext(ExpenseContext);
  if (context === undefined) {
    throw new Error('useExpenseContext must be used within an ExpenseProvider');
  }
  return context;
};
