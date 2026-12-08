import { API_ENDPOINTS } from '../config/api';
import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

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
  vatRate?: number;
  vatAmount?: number;
  amountBeforeVat?: number;
  waiterName?: string;
  waiterId?: string;
}

interface FinanceContextType {
  transactions: FinanceTransaction[];
  loading: boolean;
  addTransaction: (transaction: Omit<FinanceTransaction, 'id' | 'date'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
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
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Fetch transactions from MongoDB API
  const fetchTransactions = async () => {
    try {
      console.log('🔥 [FinanceContext] Fetching transactions from API');
      const response = await axios.get(API_ENDPOINTS.financeTransactions);
      
      if (response.data.success) {
        const fetchedTransactions = response.data.data || [];
        
        // 🔥🔥🔥 AGGRESSIVE FIX: Populate missing waiter names from orders
        console.log('🔥 [FinanceContext] Populating waiter names for transactions...');
        
        // Fetch all orders to look up waiter info
        let allOrders: any[] = [];
        try {
          const ordersResponse = await axios.get(API_ENDPOINTS.orders || `${API_ENDPOINTS.base}/orders`);
          if (ordersResponse.data.success) {
            allOrders = ordersResponse.data.data || [];
          }
        } catch (err) {
          console.error('[FinanceContext] Failed to fetch orders for waiter lookup:', err);
        }
        
        // Fetch all users to look up waiter names
        let allUsers: any[] = [];
        try {
          const usersResponse = await axios.get(`${API_ENDPOINTS.base}/users`);
          if (usersResponse.data.success) {
            allUsers = usersResponse.data.data || [];
          }
        } catch (err) {
          console.error('[FinanceContext] Failed to fetch users for waiter lookup:', err);
        }
        
        // Enrich transactions with waiter names
        const enrichedTransactions = fetchedTransactions.map((t: any) => {
          // Skip if waiterName already exists
          if (t.waiterName && t.waiterName !== 'N/A') {
            return { ...t, date: new Date(t.date) };
          }
          
          // Try to find waiter name from order
          if (t.orderId && allOrders.length > 0) {
            const matchingOrder = allOrders.find((o: any) => 
              (o.id || o._id) === t.orderId || 
              String(o.id || o._id) === String(t.orderId)
            );
            
            if (matchingOrder) {
              // Try to get waiter name from order
              let waiterName = matchingOrder.createdByName;
              
              // If no createdByName, look up from users
              if (!waiterName && matchingOrder.createdBy && allUsers.length > 0) {
                const waiterUser = allUsers.find((u: any) => 
                  (u._id || u.id) === matchingOrder.createdBy
                );
                
                if (waiterUser) {
                  waiterName = `${waiterUser.firstName || ''} ${waiterUser.lastName || ''}`.trim();
                }
              }
              
              if (waiterName) {
                console.log(`✅ [FinanceContext] Populated waiter for txn ${t.id}: ${waiterName}`);
                return {
                  ...t,
                  date: new Date(t.date),
                  waiterName,
                  waiterId: matchingOrder.createdBy
                };
              }
            }
          }
          
          // No waiter found
          return { ...t, date: new Date(t.date) };
        });
        
        console.log('✅ [FinanceContext] Loaded from MongoDB:', enrichedTransactions.length, 'transactions');
        setTransactions(enrichedTransactions);
      }
    } catch (error) {
      console.error('❌ [FinanceContext] Error fetching transactions:', error);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  // Load on mount + poll for updates every 5 seconds
  useEffect(() => {
    console.log('🚀 [FinanceContext] Component mounted - fetching from API');
    fetchTransactions();
    
    // Smart polling: 15s active, 120s when hidden
    let interval: NodeJS.Timeout;
    let isTabVisible = true;
    
    const startPolling = () => {
      const pollInterval = isTabVisible ? 30000 : 180000; // 30s / 3min (optimized)
      interval = setInterval(fetchTransactions, pollInterval);
    };
    
    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      clearInterval(interval);
      if (isTabVisible) fetchTransactions();
      startPolling();
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    startPolling();
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const addTransaction = async (transaction: Omit<FinanceTransaction, 'id' | 'date'>) => {
    try {
      console.log('🔥 [FinanceContext] Adding transaction via API:', transaction);
      const response = await axios.post(API_ENDPOINTS.financeTransactions, {
        ...transaction,
        id: `txn-${Date.now()}`,
        date: new Date(),
      });
      
      if (response.data.success) {
        console.log('✅ [FinanceContext] Transaction added, refreshing...');
        await fetchTransactions();
      }
    } catch (error) {
      console.error('❌ [FinanceContext] Error adding transaction:', error);
      alert('Failed to add transaction. Please check your connection.');
    }
  };

  const deleteTransaction = async (id: string) => {
    try {
      console.log('🔥 [FinanceContext] Deleting transaction via API:', id);
      const response = await axios.delete(`${API_ENDPOINTS.financeTransactions}/${id}`);
      
      if (response.data.success) {
        console.log('✅ [FinanceContext] Transaction deleted, refreshing...');
        await fetchTransactions();
      }
    } catch (error: any) {
      // Handle 404 errors gracefully - transaction already deleted or doesn't exist
      if (error.response && error.response.status === 404) {
        console.log('⏭️ [FinanceContext] Transaction already deleted or not found:', id);
        await fetchTransactions(); // Refresh to sync state
      } else {
        console.error('❌ [FinanceContext] Error deleting transaction:', error);
        alert('Failed to delete transaction. Please check your connection.');
      }
    }
  };

  const clearAllTransactions = async () => {
    try {
      const totalCount = transactions.length;
      console.log('🔥 [FinanceContext] Starting bulk transaction deletion');
      console.log(`📊 [FinanceContext] Total transactions to delete: ${totalCount}`);
      
      if (totalCount === 0) {
        console.log('✅ [FinanceContext] No transactions to delete');
        return { successCount: 0, failCount: 0, total: 0 };
      }
      
      // Frontend-backend sync check before attempting deletes
      try {
        console.log('🔍 [FinanceContext] Performing frontend-backend sync check...');
        const syncResponse = await axios.get(API_ENDPOINTS.financeTransactions);
        const backendTransactions = syncResponse.data.data || [];
        const backendCount = backendTransactions.length;
        
        console.log(`📊 [FinanceContext] Sync check: Frontend has ${totalCount} transactions, Backend has ${backendCount}`);
        
        if (totalCount !== backendCount) {
          console.warn(`⚠️ [FinanceContext] SYNC MISMATCH DETECTED: Frontend=${totalCount}, Backend=${backendCount}`);
          console.warn(`⚠️ [FinanceContext] Difference: ${Math.abs(totalCount - backendCount)} transactions out of sync`);
          
          // Check which transactions exist in frontend but not backend
          const frontendIds = new Set(transactions.map(t => t.id || (t as any)._id));
          const backendIds = new Set(backendTransactions.map((t: any) => t.id || t._id));
          
          const missingInBackend = Array.from(frontendIds).filter(id => !backendIds.has(id));
          if (missingInBackend.length > 0) {
            console.warn(`⚠️ [FinanceContext] ${missingInBackend.length} transactions exist in frontend but not in backend:`, missingInBackend.slice(0, 5));
          }
        } else {
          console.log('✅ [FinanceContext] Frontend and backend are in sync');
        }
      } catch (syncError: any) {
        console.error('⚠️ [FinanceContext] Sync check failed:', syncError.message);
        console.log('⏭️ [FinanceContext] Continuing with deletion despite sync check failure...');
      }
      
      // Use bulk delete endpoint
      try {
        console.log('🗑️ [FinanceContext] Calling bulk delete endpoint...');
        const response = await axios.delete(API_ENDPOINTS.financeTransactions);
        
        if (response.data.success) {
          const deletedCount = response.data.deletedCount || 0;
          console.log(`✅ [FinanceContext] Bulk delete successful: ${deletedCount} transactions deleted`);
          
          // Refresh to show empty list
          await fetchTransactions();
          
          return { 
            successCount: deletedCount, 
            failCount: totalCount - deletedCount, 
            total: totalCount 
          };
        } else {
          throw new Error('Bulk delete returned success=false');
        }
      } catch (bulkError: any) {
        console.error('⚠️ [FinanceContext] Bulk delete failed, falling back to individual deletes:', bulkError.message);
        
        // Fallback: Delete individually with proper 404 handling
        let successCount = 0;
        let alreadyDeletedCount = 0;
        let failCount = 0;
        
        for (let i = 0; i < transactions.length; i++) {
          const transaction = transactions[i];
          try {
            const id = transaction.id || (transaction as any)._id;
            console.log(`🗑️ [FinanceContext] Deleting transaction ${i + 1}/${transactions.length}: ${id}`);
            
            const response = await axios.delete(`${API_ENDPOINTS.financeTransactions}/${id}`);
            
            if (response.data.success) {
              successCount++;
              console.log(`✅ [FinanceContext] Transaction ${id} deleted (${successCount + alreadyDeletedCount}/${transactions.length})`);
            } else {
              failCount++;
              console.error(`❌ [FinanceContext] Failed to delete ${id}`);
            }
          } catch (err: any) {
            // Handle 404 errors - transaction already deleted or never existed
            if (err.response && err.response.status === 404) {
              alreadyDeletedCount++;
              console.log(`⏭️ [FinanceContext] Transaction already deleted (${successCount + alreadyDeletedCount}/${transactions.length})`);
            } else {
              failCount++;
              console.error(`❌ [FinanceContext] Error deleting transaction:`, err.message);
            }
          }
        }
        
        console.log(`🎉 [FinanceContext] Individual delete complete!`);
        console.log(`✅ Successfully deleted: ${successCount}`);
        console.log(`⏭️ Already deleted: ${alreadyDeletedCount}`);
        console.log(`❌ Failed: ${failCount}`);
        
        // Refresh to show updated list
        await fetchTransactions();
        
        return { 
          successCount: successCount + alreadyDeletedCount, 
          failCount, 
          total: transactions.length 
        };
      }
    } catch (error) {
      console.error('❌ [FinanceContext] CRITICAL ERROR in clearAllTransactions:', error);
      throw error;
    }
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
    loading,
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
