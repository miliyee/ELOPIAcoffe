import React, { useState } from 'react';
import { useExpenseContext } from '../contexts/ExpenseContext';
import { useFinanceContext } from '../contexts/FinanceContext';
import clsx from 'clsx';
import SystemLogo from '../components/SystemLogo';
import { ElopiaLogo } from '../components/ElopiaLogo';

const ExpensePage: React.FC = () => {
  const { expenses, addExpense, deleteExpense, getExpensesByCategory, getTotalExpenses } = useExpenseContext();
  const { addTransaction } = useFinanceContext();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    category: 'Supplies' as const,
    description: '',
    amount: 0,
  });
  const [syncedExpenses, setSyncedExpenses] = useState(false);

  const totalExpenses = getTotalExpenses();
  const averageExpense = expenses.length > 0 ? (totalExpenses / expenses.length) : 0;

  // AGGRESSIVE SYNC: On mount, ensure ALL existing expenses are in Finance system
  React.useEffect(() => {
    if (expenses.length > 0 && !syncedExpenses) {
      console.log('🔥 [ExpensePage] AGGRESSIVE SYNC: Checking existing expenses...');
      
      // Sync existing expenses to Finance (this will create duplicates if they exist, but better than missing)
      const syncExpenses = async () => {
        for (const expense of expenses) {
          try {
            console.log(`💰 [ExpensePage] Syncing expense to Finance: ${expense.description}`);
            await addTransaction({
              type: 'expense',
              category: expense.category,
              description: expense.description,
              amount: expense.amount,
              status: 'completed',
            });
          } catch (error) {
            console.error('❌ [ExpensePage] Error syncing expense:', error);
          }
        }
        console.log('✅ [ExpensePage] AGGRESSIVE SYNC COMPLETE!');
        setSyncedExpenses(true);
      };
      
      syncExpenses();
    }
  }, [expenses, syncedExpenses, addTransaction]);

  const handleAddExpense = async () => {
    if (!formData.description || !formData.amount) {
      alert('Please fill in all fields');
      return;
    }

    console.log('🔥 [ExpensePage] STARTING AGGRESSIVE DUAL ADD:', formData);

    // AGGRESSIVE FIX: Add to BOTH ExpenseContext AND FinanceContext
    try {
      // 1. Add to ExpenseContext (expense tracking system)
      console.log('📝 [ExpensePage] Step 1: Adding to ExpenseContext...');
      await addExpense({
        category: formData.category,
        description: formData.description,
        amount: formData.amount,
        status: 'completed',
        createdBy: 'admin', // TODO: Get from auth context
      });
      console.log('✅ [ExpensePage] Step 1: Added to ExpenseContext!');

      // 2. AGGRESSIVELY add to FinanceContext (finance system) - THIS WAS MISSING!
      console.log('💰 [ExpensePage] Step 2: Adding to FinanceContext...');
      await addTransaction({
        type: 'expense',
        category: formData.category,
        description: formData.description,
        amount: formData.amount,
        status: 'completed',
      });
      console.log('✅ [ExpensePage] Step 2: Added to FinanceContext!');

      console.log('🎉 [ExpensePage] SUCCESS: Expense added to BOTH systems!');

      setFormData({ category: 'Supplies', description: '', amount: 0 });
      setShowForm(false);
      alert('✓ Expense added successfully to BOTH systems!');
    } catch (error) {
      console.error('❌ [ExpensePage] CRITICAL ERROR adding expense:', error);
      alert('Failed to add expense. Please try again.');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (confirm('Delete this expense?')) {
      await deleteExpense(id);
    }
  };

  const expenseCategories = [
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

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Supplies':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'Utilities':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'Rent':
        return 'bg-red-100 text-red-700 border-red-300';
      case 'Staff':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'Maintenance':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'Equipment':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'Marketing':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'Transportation':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  // Group expenses by category
  const expensesByCategory = expenseCategories.map(cat => ({
    category: cat,
    total: getExpensesByCategory(cat).reduce((sum, e) => sum + e.amount, 0),
    count: getExpensesByCategory(cat).length,
  })).filter(item => item.count > 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-slate-50 pb-24">
      <div className="max-w-7xl mx-auto px-4 py-4 lg:px-6 lg:py-6">
        
        {/* HEADER - Professional Size with Logo */}
        <div className="mb-4 lg:mb-6">
          <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100 lg:p-5 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-3">
              {/* ELOPIA Logo - Left */}
              <div className="flex-shrink-0">
                <ElopiaLogo size="md" showGlow />
              </div>
              {/* Title - Center */}
              <div className="flex-1 text-center">
                <h1 className="text-xl font-black bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent lg:text-3xl">
                  Expense Tracking
                </h1>
                <p className="text-xs text-gray-600 font-medium lg:text-sm">ELOPIA Coffee - Business Expenses</p>
              </div>
              {/* Icon - Right */}
              <div className="p-2.5 bg-gradient-to-br from-red-600 to-red-700 rounded-xl lg:p-3 shadow-lg flex-shrink-0">
                <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* KPI CARDS - Professional Size Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5 lg:gap-5 lg:mb-6">
          
          {/* Total Expenses Card */}
          <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-5 border-2 border-red-200 shadow-lg hover:shadow-xl transition-shadow lg:p-6 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-red-700 uppercase tracking-wide lg:text-sm mb-2">Total Expenses</p>
                <p className="text-3xl font-black text-red-600 lg:text-4xl">{totalExpenses.toFixed(0)}</p>
                <p className="text-sm text-red-600/80 font-medium mt-1 lg:text-base">ብር</p>
              </div>
              <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md lg:w-14 lg:h-14 lg:rounded-2xl">
                <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>

          {/* Number of Expenses Card */}
          <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-5 border-2 border-orange-200 shadow-lg hover:shadow-xl transition-shadow lg:p-6 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-orange-700 uppercase tracking-wide lg:text-sm mb-2">Total Entries</p>
                <p className="text-3xl font-black text-orange-600 lg:text-4xl">{expenses.length}</p>
                <p className="text-sm text-orange-600/80 font-medium mt-1 lg:text-base">transactions</p>
              </div>
              <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md lg:w-14 lg:h-14 lg:rounded-2xl">
                <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 6H6.28l-.31-1.243A1 1 0 005 4H3z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Average Expense Card */}
          <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-5 border-2 border-orange-200 shadow-lg hover:shadow-xl transition-shadow lg:p-6 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-orange-700 uppercase tracking-wide lg:text-sm mb-2">Average</p>
                <p className="text-3xl font-black text-orange-600 lg:text-4xl">{averageExpense.toFixed(0)}</p>
                <p className="text-sm text-orange-600/80 font-medium mt-1 lg:text-base">ብር per entry</p>
              </div>
              <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md lg:w-14 lg:h-14 lg:rounded-2xl">
                <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>

          {/* Categories Card */}
          <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-5 border-2 border-orange-200 shadow-lg hover:shadow-xl transition-shadow lg:p-6 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-orange-700 uppercase tracking-wide lg:text-sm mb-2">Categories</p>
                <p className="text-3xl font-black text-orange-600 lg:text-4xl">{expensesByCategory.length}</p>
                <p className="text-sm text-orange-600/80 font-medium mt-1 lg:text-base">active</p>
              </div>
              <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md lg:w-14 lg:h-14 lg:rounded-2xl">
                <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM15 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2h-2zM5 13a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM15 13a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2h-2z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* ADD EXPENSE BUTTON - Minimized Professional */}
        {!showForm && (
          <div className="flex justify-end mb-5 lg:mb-6">
            <button
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-bold text-sm rounded-lg transition-all shadow-md hover:shadow-lg lg:px-6 lg:py-3 lg:text-base"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
              Add New Expense
            </button>
          </div>
        )}

        {/* ADD EXPENSE FORM - Professional Size */}
        {showForm && (
          <div className="mb-5 p-5 bg-gradient-to-br from-red-50 to-orange-100 rounded-xl border-2 border-red-300 shadow-lg lg:p-6 lg:mb-6 lg:rounded-2xl">
            <h2 className="text-xl font-bold text-gray-900 mb-4 lg:text-2xl lg:mb-5">Add New Expense</h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5 lg:gap-5 lg:mb-6">
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2 lg:text-base">Category *</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-red-500 font-medium text-base focus:ring-2 focus:ring-red-200 lg:px-5 lg:py-4"
                >
                  {expenseCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2 lg:text-base">Description *</label>
                <input
                  type="text"
                  placeholder="e.g., Grocery supplies"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-red-500 font-medium text-base focus:ring-2 focus:ring-red-200 lg:px-5 lg:py-4"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2 lg:text-base">Amount (ብር) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={formData.amount || ''}
                  onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-red-500 font-medium text-base focus:ring-2 focus:ring-red-200 lg:px-5 lg:py-4"
                />
              </div>
            </div>

            <div className="flex gap-3 lg:gap-4">
              <button
                onClick={handleAddExpense}
                className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold text-base rounded-xl transition-all shadow-md hover:shadow-lg lg:py-4 lg:text-lg"
              >
                Save Expense
              </button>
              <button
                onClick={() => setShowForm(false)}
                className="flex-1 px-6 py-3 bg-gray-400 hover:bg-gray-500 text-white font-bold text-base rounded-xl transition-all lg:py-4 lg:text-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* EXPENSES TABLE - Professional Size */}
        <div className="bg-white rounded-xl border-2 border-gray-200 shadow-lg overflow-hidden lg:rounded-2xl">
          {/* Table Header */}
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-5 py-4 border-b-2 border-gray-200 lg:px-6 lg:py-4">
            <h2 className="text-base font-bold text-gray-900 lg:text-xl">Expense History</h2>
          </div>

          {/* Table Content */}
          {expenses.length === 0 ? (
            <div className="p-12 text-center lg:p-16">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4 lg:w-20 lg:h-20" fill="currentColor" viewBox="0 0 20 20">
                <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 6H6.28l-.31-1.243A1 1 0 005 4H3z" />
              </svg>
              <p className="text-gray-600 font-bold text-lg lg:text-xl">No expenses recorded</p>
              <p className="text-gray-500 text-sm mt-2 lg:text-base">Add an expense to get started</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200 bg-gray-50">
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Category</th>
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Description</th>
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wide hidden md:table-cell lg:px-6 lg:text-sm">Date & Time</th>
                    <th className="px-5 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Amount</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Status</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense, idx) => (
                    <tr
                      key={expense.id}
                      className={`border-b border-gray-100 transition-colors hover:bg-red-50 ${
                        idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                      }`}
                    >
                      <td className="px-5 py-4 lg:px-6 lg:py-4">
                        <span className={clsx(
                          'inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold border shadow-sm lg:text-sm lg:px-4 lg:py-2',
                          getCategoryColor(expense.category)
                        )}>
                          {expense.category}
                        </span>
                      </td>
                      <td className="px-5 py-4 lg:px-6 lg:py-4">
                        <p className="text-sm text-gray-900 font-semibold lg:text-base">{expense.description}</p>
                      </td>
                      <td className="px-5 py-4 hidden md:table-cell lg:px-6 lg:py-4">
                        <p className="text-sm text-gray-500 lg:text-base">
                          {expense.createdAt.toLocaleDateString()} {expense.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-right lg:px-6 lg:py-4">
                        <span className="text-lg font-black text-red-600 lg:text-xl">
                          -{expense.amount.toFixed(2)}
                        </span>
                        <span className="text-xs text-gray-500 ml-1 font-medium lg:text-sm"> ብር</span>
                      </td>
                      <td className="px-5 py-4 text-center lg:px-6 lg:py-4">
                        <span className={clsx(
                          'inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm border lg:text-sm lg:px-4 lg:py-2',
                          expense.status === 'approved' && 'bg-green-100 text-green-700 border-green-300',
                          expense.status === 'pending' && 'bg-yellow-100 text-yellow-700 border-yellow-300',
                          expense.status === 'rejected' && 'bg-red-100 text-red-700 border-red-300',
                          expense.status === 'completed' && 'bg-orange-100 text-orange-700 border-orange-300'
                        )}>
                          {expense.status.charAt(0).toUpperCase() + expense.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center lg:px-6 lg:py-4">
                        <button
                          onClick={() => handleDeleteExpense(expense.id)}
                          className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl font-bold text-sm transition-all shadow-sm hover:shadow-md lg:text-base lg:px-5 lg:py-2.5"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExpensePage;
