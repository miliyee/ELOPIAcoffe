import React, { useState } from 'react';
import { useFinanceContext } from '../contexts/FinanceContext';
import { useOrderContext } from '../contexts/OrderContext';
import { useExpenseContext } from '../contexts/ExpenseContext';
import clsx from 'clsx';
import SystemLogo from '../components/SystemLogo';
import { ElopiaLogo } from '../components/ElopiaLogo';
import { formatEthiopianDate } from '../utils/ethiopianCalendar';
import * as XLSX from 'xlsx';
import axios from 'axios';
import { API_ENDPOINTS } from '../config/api';

const FinancePage: React.FC = () => {
  const { transactions, getTotalIncome, getTotalExpense, getTotalVAT, getIncomeWithoutVAT, clearAllTransactions } = useFinanceContext();
  const { clearPaidOrders, orders } = useOrderContext();
  const { clearAllExpenses } = useExpenseContext();
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense' | 'vat'>('all');
  const [transactionModal, setTransactionModal] = useState<{ isOpen: boolean; transaction: any | null }>({
    isOpen: false,
    transaction: null,
  });
  const [approveModal, setApproveModal] = useState(false);

  const totalIncome = getTotalIncome();
  const totalExpense = getTotalExpense();
  const totalVAT = getTotalVAT();
  const incomeWithoutVAT = getIncomeWithoutVAT();
  
  // Calculate profit WITHOUT VAT: Income (excl. VAT) - Expenses
  const netProfit = incomeWithoutVAT - totalExpense;
  const profitMargin = incomeWithoutVAT > 0 ? ((netProfit / incomeWithoutVAT) * 100).toFixed(1) : '0';

  // Get VAT transactions (all income transactions with VAT)
  const vatTransactions = transactions.filter(t => t.type === 'income' && t.vatAmount && t.vatAmount > 0);

  const filteredTransactions = 
    filterType === 'vat' 
      ? vatTransactions
      : filterType === 'all'
        ? transactions
        : transactions.filter(t => t.type === filterType);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-orange-100 text-orange-700 border border-orange-300';
      case 'pending':
        return 'bg-orange-100 text-orange-700 border border-orange-300';
      case 'failed':
        return 'bg-red-100 text-red-700 border border-red-300';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  // Helper function to get bank icon
  const getBankIcon = (bankName?: string) => {
    if (!bankName) return null;
    
    const lowerBank = bankName.toLowerCase();
    
    // Cash payment
    if (lowerBank === 'cash') {
      return (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"/>
        </svg>
      );
    }
    
    // Mobile wallets
    if (lowerBank.includes('telebirr') || lowerBank.includes('pesa')) {
      return (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path d="M4 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V2zm2 0v16h8V2H6z"/>
        </svg>
      );
    }
    
    // Commercial banks
    return (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
        <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2h2v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7zM8 12a1 1 0 100-2 1 1 0 000 2z"/>
      </svg>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50 to-slate-50 pb-24">
      <div className="w-full px-4 py-4 lg:px-8 lg:py-6">
        
        {/* HEADER - Professional Size with Logo */}
        <div className="mb-4 lg:mb-6">
          <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100 lg:p-5 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-3">
              {/* Left Section: Logo Only */}
              <div className="flex items-center gap-3 flex-shrink-0">
                <ElopiaLogo size="md" showGlow />
              </div>
              {/* Title - Center */}
              <div className="flex-1 text-center">
                <h1 className="text-xl font-black bg-gradient-to-r from-orange-600 to-orange-600 bg-clip-text text-transparent lg:text-3xl">
                  Finance Dashboard
                </h1>
                <p className="text-xs text-gray-600 font-medium lg:text-sm">ELOPIA Coffee - Financial Analysis</p>
              </div>
              {/* Icon - Right */}
              <div className="p-2.5 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl lg:p-3 shadow-lg flex-shrink-0">
                <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* KPI CARDS - Professional Size Grid with VAT Card */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4 lg:gap-5 lg:mb-6">
          
          {/* Income Card (without VAT) */}
          <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-3 border-2 border-orange-200 shadow-lg hover:shadow-xl transition-shadow lg:p-6 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-2 lg:gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold text-orange-700 uppercase tracking-wide lg:text-sm mb-1 lg:mb-2">Income (excl. VAT)</p>
                <p className="text-xl font-black text-orange-600 lg:text-4xl">{incomeWithoutVAT.toFixed(0)}</p>
                <p className="text-xs text-orange-600/80 font-medium mt-0.5 lg:text-base lg:mt-1">ብር</p>
              </div>
              <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md lg:w-14 lg:h-14 lg:rounded-2xl">
                <svg className="w-5 h-5 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" />
                </svg>
              </div>
            </div>
          </div>

          {/* VAT Card - NEW */}
          <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-3 border-2 border-orange-200 shadow-lg hover:shadow-xl transition-shadow lg:p-6 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-2 lg:gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold text-orange-700 uppercase tracking-wide lg:text-sm mb-1 lg:mb-2">Total VAT</p>
                <p className="text-xl font-black text-orange-600 lg:text-4xl">{totalVAT.toFixed(0)}</p>
                <p className="text-xs text-orange-600/80 font-medium mt-0.5 lg:text-base lg:mt-1">ብር</p>
              </div>
              <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md lg:w-14 lg:h-14 lg:rounded-2xl">
                <svg className="w-5 h-5 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  <path d="M12 10a1 1 0 100 2 1 1 0 000-2z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Expense Card */}
          <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-3 border-2 border-red-200 shadow-lg hover:shadow-xl transition-shadow lg:p-6 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-2 lg:gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold text-red-700 uppercase tracking-wide lg:text-sm mb-1 lg:mb-2">Expenses</p>
                <p className="text-xl font-black text-red-600 lg:text-4xl">{totalExpense.toFixed(0)}</p>
                <p className="text-xs text-red-600/80 font-medium mt-0.5 lg:text-base lg:mt-1">ብር</p>
              </div>
              <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md lg:w-14 lg:h-14 lg:rounded-2xl">
                <svg className="w-5 h-5 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>

          {/* Profit Card */}
          <div className={`rounded-xl p-3 border-2 shadow-lg hover:shadow-xl transition-shadow lg:p-6 lg:rounded-2xl ${netProfit >= 0 ? 'bg-gradient-to-br from-orange-50 to-orange-50 border-orange-200' : 'bg-gradient-to-br from-red-50 to-orange-50 border-red-200'}`}>
            <div className="flex items-center justify-between gap-2 lg:gap-3">
              <div className="flex-1 min-w-0">
                <p className={`text-[10px] font-bold uppercase tracking-wide lg:text-sm mb-1 lg:mb-2 ${netProfit >= 0 ? 'text-orange-700' : 'text-red-700'}`}>Profit</p>
                <p className={`text-xl font-black lg:text-4xl ${netProfit >= 0 ? 'text-orange-600' : 'text-red-600'}`}>
                  {netProfit >= 0 ? '+' : ''}{netProfit.toFixed(0)}
                </p>
                <p className={`text-xs font-medium mt-0.5 lg:text-base lg:mt-1 ${netProfit >= 0 ? 'text-orange-600/80' : 'text-red-600/80'}`}>ብር</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md lg:w-14 lg:h-14 lg:rounded-2xl ${netProfit >= 0 ? 'bg-orange-500' : 'bg-red-500'}`}>
                <svg className="w-5 h-5 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Margin Card */}
          <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-3 border-2 border-orange-200 shadow-lg hover:shadow-xl transition-shadow lg:p-6 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-2 lg:gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold text-orange-700 uppercase tracking-wide lg:text-sm mb-1 lg:mb-2">Margin</p>
                <p className="text-xl font-black text-orange-600 lg:text-4xl">{profitMargin}%</p>
                <p className="text-xs text-orange-600/80 font-medium mt-0.5 lg:text-base lg:mt-1">ROI</p>
              </div>
              <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md lg:w-14 lg:h-14 lg:rounded-2xl">
                <svg className="w-5 h-5 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* FILTER TABS - Professional Size with VAT Tab */}
        <div className="flex gap-2 mb-4 border-b-2 border-gray-200 pb-0 overflow-x-auto lg:gap-3 lg:mb-5">
          <button
            onClick={() => setFilterType('all')}
            className={clsx(
              'px-5 py-3 text-sm font-bold transition-all border-b-4 flex items-center gap-2 whitespace-nowrap flex-shrink-0 lg:px-6 lg:py-3 lg:text-base',
              filterType === 'all'
                ? 'text-gray-900 border-gray-900 bg-gray-50'
                : 'text-gray-600 border-transparent hover:text-gray-900 hover:bg-gray-50'
            )}
          >
            <svg className="w-5 h-5 lg:w-5 lg:h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 6a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2zm0 6a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2z" clipRule="evenodd" />
            </svg>
            All Transactions
            <span className="ml-1 bg-gray-700 text-white rounded-full px-2.5 py-0.5 text-xs font-bold">
              {transactions.length}
            </span>
          </button>

          <button
            onClick={() => setFilterType('income')}
            className={clsx(
              'px-5 py-3 text-sm font-bold transition-all border-b-4 flex items-center gap-2 whitespace-nowrap flex-shrink-0 lg:px-6 lg:py-3 lg:text-base',
              filterType === 'income'
                ? 'text-orange-600 border-orange-600 bg-orange-50'
                : 'text-gray-600 border-transparent hover:text-orange-600 hover:bg-orange-50'
            )}
          >
            <svg className="w-5 h-5 lg:w-5 lg:h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" />
            </svg>
            Income
            <span className="ml-1 bg-orange-600 text-white rounded-full px-2.5 py-0.5 text-xs font-bold">
              {transactions.filter(t => t.type === 'income').length}
            </span>
          </button>

          <button
            onClick={() => setFilterType('vat')}
            className={clsx(
              'px-5 py-3 text-sm font-bold transition-all border-b-4 flex items-center gap-2 whitespace-nowrap flex-shrink-0 lg:px-6 lg:py-3 lg:text-base',
              filterType === 'vat'
                ? 'text-orange-600 border-orange-600 bg-orange-50'
                : 'text-gray-600 border-transparent hover:text-orange-600 hover:bg-orange-50'
            )}
          >
            <svg className="w-5 h-5 lg:w-5 lg:h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              <path d="M12 10a1 1 0 100 2 1 1 0 000-2z" />
            </svg>
            VAT Details
            <span className="ml-1 bg-orange-600 text-white rounded-full px-2.5 py-0.5 text-xs font-bold">
              {vatTransactions.length}
            </span>
          </button>

          <button
            onClick={() => setFilterType('expense')}
            className={clsx(
              'px-5 py-3 text-sm font-bold transition-all border-b-4 flex items-center gap-2 whitespace-nowrap flex-shrink-0 lg:px-6 lg:py-3 lg:text-base',
              filterType === 'expense'
                ? 'text-red-600 border-red-600 bg-red-50'
                : 'text-gray-600 border-transparent hover:text-red-600 hover:bg-red-50'
            )}
          >
            <svg className="w-5 h-5 lg:w-5 lg:h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
            Expenses
            <span className="ml-1 bg-red-600 text-white rounded-full px-2.5 py-0.5 text-xs font-bold">
              {transactions.filter(t => t.type === 'expense').length}
            </span>
          </button>
        </div>

        {/* TRANSACTIONS TABLE - Professional Size with VAT Column */}
        <div className="bg-white rounded-xl border-2 border-gray-200 shadow-lg overflow-hidden lg:rounded-2xl">
          {/* Table Header with Download Button */}
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-5 py-4 border-b-2 border-gray-200 lg:px-6 lg:py-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900 lg:text-xl">
              {filterType === 'vat' ? 'VAT Transaction Details' : 'Transaction History'}
            </h2>
            {transactions.length > 0 && (
              <button
                onClick={() => {
                  // Get current Ethiopian date
                  const currentDate = new Date();
                  const ethiopianDate = formatEthiopianDate(currentDate, true); // Includes day name
                  
                  // Create header data with Ethiopian date
                  const headerData = [
                    { A: 'ELOPIA Coffee - Transaction Report' },
                    { A: `Report Date: ${ethiopianDate}` },
                    { A: '' }, // Empty row
                  ];
                  
                  // Prepare transaction data for Excel
                  const excelData = transactions.map((t, index) => ({
                    '#': index + 1,
                    'Date': new Date(t.timestamp || Date.now()).toLocaleString(),
                    'Type': t.type.toUpperCase(),
                    'Category': t.category || (t.type === 'income' ? 'Sales' : 'N/A'),
                    'Waiter': t.waiterName || 'N/A',
                    'Payment Method': t.bankName || 'N/A',
                    'Transaction ID': t.transactionRef || 'N/A',
                    'Amount Before VAT': t.amountBeforeVat ? t.amountBeforeVat.toFixed(2) : t.amount.toFixed(2),
                    'VAT Rate': t.vatRate ? `${t.vatRate}%` : '0%',
                    'VAT Amount': t.vatAmount ? t.vatAmount.toFixed(2) : '0.00',
                    'Total Amount': t.amount.toFixed(2),
                    'Status': t.status.toUpperCase(),
                  }));
                  
                  // Add summary row
                  excelData.push({});
                  excelData.push({
                    '#': '',
                    'Date': 'SUMMARY',
                    'Type': '',
                    'Category': '',
                    'Waiter': '',
                    'Payment Method': '',
                    'Transaction ID': '',
                    'Amount Before VAT': '',
                    'VAT Rate': '',
                    'VAT Amount': '',
                    'Total Amount': '',
                    'Status': '',
                  });
                  excelData.push({
                    '#': '',
                    'Date': 'Total Income (excl. VAT)',
                    'Type': '',
                    'Category': '',
                    'Waiter': '',
                    'Payment Method': '',
                    'Transaction ID': '',
                    'Amount Before VAT': '',
                    'VAT Rate': '',
                    'VAT Amount': '',
                    'Total Amount': incomeWithoutVAT.toFixed(2),
                    'Status': '',
                  });
                  excelData.push({
                    '#': '',
                    'Date': 'Total VAT',
                    'Type': '',
                    'Category': '',
                    'Waiter': '',
                    'Payment Method': '',
                    'Transaction ID': '',
                    'Amount Before VAT': '',
                    'VAT Rate': '',
                    'VAT Amount': totalVAT.toFixed(2),
                    'Total Amount': '',
                    'Status': '',
                  });
                  excelData.push({
                    '#': '',
                    'Date': 'Total Expenses',
                    'Type': '',
                    'Category': '',
                    'Waiter': '',
                    'Payment Method': '',
                    'Transaction ID': '',
                    'Amount Before VAT': '',
                    'VAT Rate': '',
                    'VAT Amount': '',
                    'Total Amount': totalExpense.toFixed(2),
                    'Status': '',
                  });
                  excelData.push({
                    '#': '',
                    'Date': 'Net Profit',
                    'Type': '',
                    'Category': '',
                    'Waiter': '',
                    'Payment Method': '',
                    'Transaction ID': '',
                    'Amount Before VAT': '',
                    'VAT Rate': '',
                    'VAT Amount': '',
                    'Total Amount': netProfit.toFixed(2),
                    'Status': '',
                  });
                  
                  // Create worksheet from header
                  const ws = XLSX.utils.json_to_sheet(headerData, { skipHeader: true });
                  
                  // Add transaction data starting from row 4 (after header)
                  XLSX.utils.sheet_add_json(ws, excelData, { origin: 'A4' });
                  
                  // Set column widths
                  ws['!cols'] = [
                    { wch: 5 },   // #
                    { wch: 20 },  // Date
                    { wch: 10 },  // Type
                    { wch: 15 },  // Category
                    { wch: 15 },  // Payment Method
                    { wch: 20 },  // Transaction ID
                    { wch: 15 },  // Amount Before VAT
                    { wch: 10 },  // VAT Rate
                    { wch: 12 },  // VAT Amount
                    { wch: 15 },  // Total Amount
                    { wch: 12 },  // Status
                  ];
                  
                  // Merge cells for title (A1:K1)
                  ws['!merges'] = [
                    { s: { r: 0, c: 0 }, e: { r: 0, c: 10 } }, // Title row
                    { s: { r: 1, c: 0 }, e: { r: 1, c: 10 } }, // Ethiopian date row
                  ];
                  
                  // Create workbook
                  const wb = XLSX.utils.book_new();
                  XLSX.utils.book_append_sheet(wb, ws, 'Transactions');
                  
                  // 🔥🔥🔥 NEW SHEET: Orders by Waiter
                  // Group transactions by waiter and get order details
                  const waiterOrders: Record<string, any[]> = {};
                  
                  transactions.forEach((t) => {
                    if (t.type === 'income' && t.waiterName) {
                      const waiterName = t.waiterName;
                      if (!waiterOrders[waiterName]) {
                        waiterOrders[waiterName] = [];
                      }
                      
                      // Find matching orders for this transaction
                      const matchingOrders = orders.filter(order => 
                        t.orderId && (order.id === t.orderId || order._id === t.orderId)
                      );
                      
                      matchingOrders.forEach(order => {
                        order.items.forEach((item, idx) => {
                          waiterOrders[waiterName].push({
                            'Waiter': waiterName,
                            'Order Number': order.orderNumber,
                            'Table': order.tableNumber || 'N/A',
                            'Item #': idx + 1,
                            'Item Name': item.name,
                            'Quantity': item.quantity,
                            'Unit Price': item.price.toFixed(2),
                            'Item Total': (item.price * item.quantity).toFixed(2),
                            'Order Total': order.totalAmount.toFixed(2),
                            'Date': new Date(order.createdAt).toLocaleString(),
                            'Status': order.status.toUpperCase(),
                          });
                        });
                      });
                    }
                  });
                  
                  // Create waiter sheet data
                  const waiterSheetData: any[] = [];
                  
                  // Header
                  waiterSheetData.push({ A: 'ELOPIA Coffee - Orders by Waiter' });
                  waiterSheetData.push({ A: `Report Date: ${ethiopianDate}` });
                  waiterSheetData.push({});
                  
                  // Add data for each waiter
                  Object.keys(waiterOrders).sort().forEach((waiterName, waiterIndex) => {
                    const waiterOrderList = waiterOrders[waiterName];
                    const waiterTotal = waiterOrderList.reduce((sum, item) => sum + parseFloat(item['Item Total']), 0);
                    const orderCount = new Set(waiterOrderList.map(item => item['Order Number'])).size;
                    
                    // Waiter header
                    waiterSheetData.push({
                      'Waiter': `🧑‍💼 ${waiterName.toUpperCase()}`,
                      'Order Number': '',
                      'Table': '',
                      'Item #': '',
                      'Item Name': `${orderCount} Orders | ${waiterOrderList.length} Items`,
                      'Quantity': '',
                      'Unit Price': '',
                      'Item Total': '',
                      'Order Total': waiterTotal.toFixed(2),
                      'Date': '',
                      'Status': '',
                    });
                    
                    // Waiter's orders
                    waiterOrderList.forEach(item => {
                      waiterSheetData.push(item);
                    });
                    
                    // Subtotal row
                    waiterSheetData.push({
                      'Waiter': '',
                      'Order Number': '',
                      'Table': '',
                      'Item #': '',
                      'Item Name': `${waiterName} SUBTOTAL`,
                      'Quantity': '',
                      'Unit Price': '',
                      'Item Total': '',
                      'Order Total': waiterTotal.toFixed(2),
                      'Date': '',
                      'Status': '',
                    });
                    
                    // Empty row between waiters
                    waiterSheetData.push({});
                  });
                  
                  // Grand total
                  const grandTotal = Object.values(waiterOrders).flat().reduce((sum, item) => sum + parseFloat(item['Item Total']), 0);
                  waiterSheetData.push({});
                  waiterSheetData.push({
                    'Waiter': '',
                    'Order Number': '',
                    'Table': '',
                    'Item #': '',
                    'Item Name': 'GRAND TOTAL',
                    'Quantity': '',
                    'Unit Price': '',
                    'Item Total': '',
                    'Order Total': grandTotal.toFixed(2),
                    'Date': '',
                    'Status': '',
                  });
                  
                  // Create waiter worksheet
                  const ws2 = XLSX.utils.json_to_sheet(waiterSheetData, { skipHeader: true });
                  
                  // Add column headers for waiter sheet
                  XLSX.utils.sheet_add_json(ws2, [{
                    'Waiter': 'Waiter',
                    'Order Number': 'Order #',
                    'Table': 'Table',
                    'Item #': 'Item #',
                    'Item Name': 'Item Name',
                    'Quantity': 'Qty',
                    'Unit Price': 'Price',
                    'Item Total': 'Item Total',
                    'Order Total': 'Order Total',
                    'Date': 'Date',
                    'Status': 'Status',
                  }], { origin: 'A4' });
                  
                  // Set column widths for waiter sheet
                  ws2['!cols'] = [
                    { wch: 20 },  // Waiter
                    { wch: 15 },  // Order Number
                    { wch: 10 },  // Table
                    { wch: 8 },   // Item #
                    { wch: 30 },  // Item Name
                    { wch: 8 },   // Quantity
                    { wch: 12 },  // Unit Price
                    { wch: 12 },  // Item Total
                    { wch: 12 },  // Order Total
                    { wch: 20 },  // Date
                    { wch: 12 },  // Status
                  ];
                  
                  // Merge cells for waiter sheet title
                  ws2['!merges'] = [
                    { s: { r: 0, c: 0 }, e: { r: 0, c: 10 } }, // Title row
                    { s: { r: 1, c: 0 }, e: { r: 1, c: 10 } }, // Date row
                  ];
                  
                  // Add waiter sheet to workbook
                  XLSX.utils.book_append_sheet(wb, ws2, 'Orders by Waiter');
                  
                  // Generate filename with current date
                  const filename = `ELOPIA_Transactions_${new Date().toISOString().split('T')[0]}.xlsx`;
                  
                  // Download
                  XLSX.writeFile(wb, filename);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-600 to-orange-600 hover:from-orange-700 hover:to-orange-700 text-white rounded-xl font-bold text-sm transition-all shadow-md hover:shadow-lg lg:px-5 lg:py-2.5 lg:text-base"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                <span className="hidden sm:inline">Download Excel</span>
                <span className="sm:hidden">Excel</span>
              </button>
            )}
          </div>

          {/* Table Content */}
          {filteredTransactions.length === 0 ? (
            <div className="p-12 text-center lg:p-16">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
              </svg>
              <p className="text-gray-600 font-bold text-lg lg:text-xl">No transactions found</p>
              <p className="text-gray-500 text-sm mt-2 lg:text-base">Transactions will appear here when available</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200 bg-gray-50">
                    <th className="px-3 py-3 text-left text-[10px] font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Type</th>
                    {(filterType === 'income' || filterType === 'all') && (
                      <>
                        <th className="px-3 py-3 text-left text-[10px] font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Waiter</th>
                        <th className="px-3 py-3 text-left text-[10px] font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Payment</th>
                        <th className="px-3 py-3 text-center text-[10px] font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Trans ID</th>
                      </>
                    )}
                    {filterType === 'vat' && (
                      <>
                        <th className="px-3 py-3 text-right text-[10px] font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Before VAT</th>
                        <th className="px-3 py-3 text-center text-[10px] font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">VAT Rate</th>
                        <th className="px-3 py-3 text-right text-[10px] font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">VAT Amount</th>
                      </>
                    )}
                    {filterType === 'expense' && (
                      <th className="px-3 py-3 text-left text-[10px] font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Category</th>
                    )}
                    <th className="px-3 py-3 text-right text-[10px] font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">
                      {filterType === 'vat' ? 'Total' : 'Amount'}
                    </th>
                    <th className="px-3 py-3 text-center text-[10px] font-bold text-gray-700 uppercase tracking-wide lg:px-6 lg:text-sm">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((transaction, idx) => (
                    <tr
                      key={transaction.id}
                      className={`border-b border-gray-100 transition-colors hover:bg-orange-50 ${
                        idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                      }`}
                    >
                      <td className="px-3 py-3 lg:px-6 lg:py-4">
                        <div className="flex items-center gap-1.5 lg:gap-3">
                          <div className={clsx(
                            'w-8 h-8 rounded-lg flex items-center justify-center shadow-sm lg:w-11 lg:h-11 lg:rounded-xl',
                            transaction.type === 'income' ? 'bg-orange-100' : 'bg-red-100'
                          )}>
                            {transaction.type === 'income' ? (
                              <svg className="w-4 h-4 text-orange-600 lg:w-5 lg:h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" />
                              </svg>
                            ) : (
                              <svg className="w-4 h-4 text-red-600 lg:w-5 lg:h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                              </svg>
                            )}
                          </div>
                          <span className="font-bold text-gray-900 capitalize text-xs lg:text-base">{transaction.type}</span>
                        </div>
                      </td>
                      {(filterType === 'income' || filterType === 'all') && (
                        <>
                          {/* Waiter Column - NEW */}
                          <td className="px-3 py-3 lg:px-6 lg:py-4">
                            {transaction.type === 'income' && transaction.waiterName ? (
                              <div className="flex items-center gap-1.5 lg:gap-2">
                                <div className="w-7 h-7 bg-orange-100 rounded-full flex items-center justify-center lg:w-9 lg:h-9">
                                  <svg className="w-3.5 h-3.5 text-orange-600 lg:w-4 lg:h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                                  </svg>
                                </div>
                                <span className="text-xs font-semibold text-gray-900 lg:text-sm">{transaction.waiterName}</span>
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400 lg:text-sm">—</span>
                            )}
                          </td>
                          {/* Payment Method Column - MOBILE VISIBLE */}
                          <td className="px-3 py-3 lg:px-6 lg:py-4">
                            {transaction.type === 'income' && transaction.bankName ? (
                              <div className="flex items-center gap-1 lg:gap-2">
                                <div className={clsx(
                                  'p-1.5 rounded-lg lg:p-2',
                                  transaction.bankName.toLowerCase() === 'cash' ? 'bg-orange-100 text-orange-700' :
                                  transaction.bankName.toLowerCase().includes('telebirr') || transaction.bankName.toLowerCase().includes('pesa') ? 'bg-orange-100 text-orange-700' :
                                  'bg-orange-100 text-orange-700'
                                )}>
                                  {getBankIcon(transaction.bankName)}
                                </div>
                                <span className="text-xs font-semibold text-gray-900 lg:text-sm">{transaction.bankName}</span>
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400 lg:text-sm">—</span>
                            )}
                          </td>
                          {/* Transaction ID Column - MOBILE VISIBLE */}
                          <td className="px-3 py-3 lg:px-6 lg:py-4 text-center">
                            {transaction.type === 'income' && transaction.transactionRef ? (
                              <button
                                onClick={() => setTransactionModal({ isOpen: true, transaction })}
                                className="inline-flex items-center gap-1 px-2 py-1 bg-orange-50 hover:bg-orange-100 text-orange-700 rounded-lg font-medium text-[10px] transition-all border border-orange-200 lg:gap-2 lg:px-3 lg:py-1.5 lg:text-sm"
                              >
                                <svg className="w-3 h-3 lg:w-4 lg:h-4" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                                </svg>
                                <span className="hidden sm:inline">View</span>
                              </button>
                            ) : (
                              <span className="text-xs text-gray-400 lg:text-sm">—</span>
                            )}
                          </td>
                        </>
                      )}
                      {filterType === 'expense' && (
                        <td className="px-3 py-3 lg:px-6 lg:py-4">
                          <span className="font-semibold text-gray-900 text-xs lg:text-base">{transaction.category}</span>
                        </td>
                      )}
                      {filterType === 'vat' && (
                        <>
                          <td className="px-3 py-3 text-right lg:px-6 lg:py-4">
                            <span className="text-sm font-bold text-gray-900 lg:text-lg">
                              {(transaction.amountBeforeVat || transaction.amount).toFixed(2)}
                            </span>
                            <span className="text-[10px] text-gray-500 ml-0.5 font-medium lg:text-sm lg:ml-1"> ብር</span>
                          </td>
                          <td className="px-3 py-3 text-center lg:px-6 lg:py-4">
                            <span className="inline-flex items-center px-2 py-1 rounded-lg text-[10px] font-bold shadow-sm bg-orange-100 text-orange-700 lg:px-3 lg:py-1.5 lg:text-sm">
                              {transaction.vatRate || 0}%
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right lg:px-6 lg:py-4">
                            <span className="text-sm font-bold text-orange-600 lg:text-lg">
                              {(transaction.vatAmount || 0).toFixed(2)}
                            </span>
                            <span className="text-[10px] text-gray-500 ml-0.5 font-medium lg:text-sm lg:ml-1"> ብር</span>
                          </td>
                        </>
                      )}
                      <td className="px-3 py-3 text-right lg:px-6 lg:py-4">
                        <span className={clsx(
                          'text-sm font-black lg:text-xl',
                          transaction.type === 'income' ? 'text-orange-600' : 'text-red-600'
                        )}>
                          {transaction.type === 'income' ? '+' : '-'}
                          {filterType === 'income' && transaction.amountBeforeVat 
                            ? transaction.amountBeforeVat.toFixed(0)
                            : transaction.amount.toFixed(0)
                          }
                        </span>
                        <span className="text-[10px] text-gray-500 ml-0.5 font-medium lg:text-sm lg:ml-1"> ብር</span>
                        {filterType === 'income' && transaction.vatAmount && transaction.vatAmount > 0 && (
                          <div className="text-[10px] text-orange-600 font-semibold mt-0.5 lg:text-xs lg:mt-1">
                            +{transaction.vatAmount.toFixed(2)} VAT
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center lg:px-6 lg:py-4">
                        <span className={clsx(
                          'inline-flex items-center px-2 py-1 rounded-lg text-[10px] font-bold shadow-sm lg:px-3 lg:py-1.5 lg:text-sm',
                          getStatusColor(transaction.status)
                        )}>
                          {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* TOTAL SUMMARY WITH APPROVE BUTTON - Only for "All Transactions" */}
        {filterType === 'all' && transactions.length > 0 && (
          <div className="mt-4 lg:mt-6">
            <div className="bg-gradient-to-r from-slate-900 via-orange-900 to-slate-900 rounded-xl p-5 shadow-2xl border-2 border-orange-500 lg:p-6">
              {/* Header */}
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-orange-500/20 rounded-lg">
                    <svg className="w-6 h-6 text-orange-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                      <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white lg:text-xl">Financial Summary</h3>
                    <p className="text-sm text-slate-400 lg:text-base">Complete overview of all transactions</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400 lg:text-sm">Total Transactions</p>
                  <p className="text-2xl font-black text-white lg:text-3xl">{transactions.length}</p>
                </div>
              </div>

              {/* Summary Grid */}
              <div className="grid grid-cols-2 gap-4 mb-5 lg:grid-cols-4 lg:gap-5 lg:mb-6">
                {/* Income */}
                <div className="bg-gradient-to-br from-orange-500/20 to-orange-500/20 rounded-lg p-4 border border-orange-500/30">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-orange-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" />
                    </svg>
                    <p className="text-xs font-bold text-orange-400 uppercase tracking-wide lg:text-sm">Income (excl. VAT)</p>
                  </div>
                  <p className="text-2xl font-black text-orange-300 lg:text-3xl">{incomeWithoutVAT.toFixed(0)}</p>
                  <p className="text-xs text-orange-400/70 mt-1 lg:text-sm">ብር</p>
                </div>

                {/* VAT */}
                <div className="bg-gradient-to-br from-orange-500/20 to-orange-500/20 rounded-lg p-4 border border-orange-500/30">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-orange-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                    <p className="text-xs font-bold text-orange-400 uppercase tracking-wide lg:text-sm">Total VAT</p>
                  </div>
                  <p className="text-2xl font-black text-orange-300 lg:text-3xl">{totalVAT.toFixed(0)}</p>
                  <p className="text-xs text-orange-400/70 mt-1 lg:text-sm">ብር</p>
                </div>

                {/* Expenses */}
                <div className="bg-gradient-to-br from-red-500/20 to-orange-500/20 rounded-lg p-4 border border-red-500/30">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                    </svg>
                    <p className="text-xs font-bold text-red-400 uppercase tracking-wide lg:text-sm">Expenses</p>
                  </div>
                  <p className="text-2xl font-black text-red-300 lg:text-3xl">{totalExpense.toFixed(0)}</p>
                  <p className="text-xs text-red-400/70 mt-1 lg:text-sm">ብር</p>
                </div>

                {/* Net Profit */}
                <div className={`rounded-lg p-4 border ${netProfit >= 0 ? 'bg-gradient-to-br from-orange-500/20 to-orange-500/20 border-orange-500/30' : 'bg-gradient-to-br from-orange-500/20 to-red-500/20 border-orange-500/30'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <svg className={`w-5 h-5 ${netProfit >= 0 ? 'text-orange-400' : 'text-orange-400'}`} fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                    </svg>
                    <p className={`text-xs font-bold uppercase tracking-wide lg:text-sm ${netProfit >= 0 ? 'text-orange-400' : 'text-orange-400'}`}>Net Profit</p>
                  </div>
                  <p className={`text-2xl font-black lg:text-3xl ${netProfit >= 0 ? 'text-orange-300' : 'text-orange-300'}`}>
                    {netProfit >= 0 ? '+' : ''}{netProfit.toFixed(0)}
                  </p>
                  <p className={`text-xs mt-1 lg:text-sm ${netProfit >= 0 ? 'text-orange-400/70' : 'text-orange-400/70'}`}>ብር</p>
                </div>
              </div>

              {/* Approve Button */}
              <div className="flex items-center justify-between bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                <div>
                  <p className="text-white font-bold text-base lg:text-lg">Ready to finalize?</p>
                  <p className="text-slate-400 text-sm lg:text-base">This will clear all transactions and reset to zero</p>
                </div>
                <button
                  onClick={() => setApproveModal(true)}
                  className="px-6 py-3 bg-gradient-to-r from-orange-600 to-orange-600 hover:from-orange-700 hover:to-orange-700 text-white rounded-xl font-bold text-sm transition-all flex items-center gap-2 shadow-lg hover:shadow-xl lg:px-8 lg:py-3.5 lg:text-base"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Approve & Reset
                </button>
              </div>
            </div>
          </div>
        )}

        {/* APPROVE CONFIRMATION MODAL */}
        {approveModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
              {/* Header */}
              <div className="bg-gradient-to-r from-red-600 to-orange-600 px-6 py-5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-lg">
                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Confirm Reset</h2>
                    <p className="text-red-100 text-sm">This action cannot be undone</p>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="p-6 space-y-4">
                <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
                  <p className="text-red-900 font-bold text-base mb-2">⚠️ Warning - Complete System Reset</p>
                  <p className="text-red-700 text-sm">
                    You are about to approve and clear <span className="font-bold">{transactions.length} transactions</span>.
                    All financial data, waiter orders, and kitchen records will be permanently deleted.
                  </p>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <p className="text-sm font-semibold text-gray-700">This will AGGRESSIVELY clear:</p>
                  <ul className="text-sm text-gray-600 space-y-1 ml-4">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                      {transactions.filter(t => t.type === 'income').length} Income transactions
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                      {transactions.filter(t => t.type === 'expense').length} Expense transactions
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                      All VAT records
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                      All payment records
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                      <strong>ALL Waiter orders (Order Status section)</strong>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                      <strong>ALL Kitchen delivered orders</strong>
                    </li>
                  </ul>
                </div>

                <p className="text-xs text-gray-500 text-center italic">
                  Make sure you have exported or backed up important data before proceeding
                </p>
              </div>

              {/* Footer */}
              <div className="bg-gray-50 px-6 py-4 flex gap-3 border-t border-gray-200">
                <button
                  onClick={() => setApproveModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-lg border-2 border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-100 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    console.log('🔥 STARTING FINANCE APPROVE & RESET');
                    
                    try {
                      // 1. Clear ALL finance transactions via API (delete each individually)
                      console.log('💰 Step 1: Clearing finance transactions...');
                      await clearAllTransactions();
                      console.log('✅ Step 1: Finance transactions cleared');
                      
                      // 🔥🔥🔥 AGGRESSIVE FIX: Clear ALL completed/ready/preparing/paid orders
                      // This removes orders from Waiter Order Status and Kitchen Delivered sections
                      console.log('🗑️ Step 1.5: Clearing ALL completed/ready/preparing/paid orders...');
                      try {
                        await clearPaidOrders(); // Now clears completed/ready/preparing/paid
                        console.log('✅ Step 1.5: All orders cleared from waiter/kitchen');
                      } catch (err) {
                        console.warn('⚠️ Step 1.5: Error clearing orders:', err);
                      }
                      
                      // 2. Clear ALL expenses from MongoDB (delete each individually)
                      console.log('💸 Step 2: Clearing expenses...');
                      try {
                        await clearAllExpenses();
                        console.log('✅ Step 2: All expenses deleted');
                      } catch (err) {
                        console.warn('⚠️ Step 2: Error clearing expenses:', err);
                      }
                      
                      // 3. Clear sessionStorage
                      console.log('🧹 Step 3: Clearing sessionStorage...');
                      sessionStorage.clear();
                      console.log('✅ Step 3: SessionStorage cleared');
                      
                      // 4. Close modal
                      setApproveModal(false);
                      
                      // 5. Show success message
                      console.log('🎉 FINANCE RESET COMPLETE!');
                      alert('✅ FINANCE APPROVED & RESET!\n\n' +
                            '✅ Financial transactions cleared\n' +
                            '✅ Expenses cleared\n' +
                            '✅ ALL ORDERS CLEARED (waiter/kitchen reset to empty)\n' +
                            '✅ Only pending orders preserved\n\n' +
                            '⚡ Refreshing data...');
                      
                      // 🚀 INSTANT REFRESH: Use context refresh instead of delayed page reload
                      await Promise.all([
                        clearAllTransactions(),
                        clearAllExpenses()
                      ]);
                      
                    } catch (error) {
                      console.error('❌ ERROR during finance reset:', error);
                      alert('Error during reset: ' + (error as any).message);
                    }
                  }}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white font-bold text-sm transition-all flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Yes, Approve & Reset
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TRANSACTION ID MODAL - Professional Design */}
        {transactionModal.isOpen && transactionModal.transaction && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
              {/* Header */}
              <div className="bg-gradient-to-r from-orange-600 to-orange-600 px-6 py-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-lg">
                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Transaction Details</h2>
                    <p className="text-orange-100 text-sm">Payment Reference Information</p>
                  </div>
                </div>
                <button
                  onClick={() => setTransactionModal({ isOpen: false, transaction: null })}
                  className="text-white hover:bg-white/20 rounded-lg p-2 transition-all"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
                {/* Transaction Info Card */}
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-5 border border-gray-200">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Order Information</p>
                      <p className="text-lg font-black text-gray-900 mt-1">{transactionModal.transaction.description}</p>
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-700 border border-orange-300">
                      Completed
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500 font-semibold uppercase">Date</p>
                      <p className="text-sm font-bold text-gray-900 mt-1">
                        {transactionModal.transaction.date.toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-semibold uppercase">Time</p>
                      <p className="text-sm font-bold text-gray-900 mt-1">
                        {transactionModal.transaction.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Payment Method - PROFESSIONAL DESIGN */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-50 rounded-xl p-5 border-2 border-blue-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" />
                    </svg>
                    <p className="text-sm font-bold text-blue-700 uppercase tracking-wide">Payment Method</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-blue-300">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-md flex-shrink-0">
                        {getBankIcon(transactionModal.transaction.bankName)}
                      </div>
                      <div className="flex-1">
                        <p className="text-lg font-black text-gray-900">{transactionModal.transaction.bankName || 'Unknown'}</p>
                        <p className="text-sm text-blue-600 font-semibold">Payment Provider</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Served By - Waiter Info - PROFESSIONAL DESIGN */}
                <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-5 border-2 border-orange-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    <p className="text-sm font-bold text-orange-700 uppercase tracking-wide">Served By</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-orange-300">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-md flex-shrink-0">
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-lg font-black text-gray-900">
                          {transactionModal.transaction.waiterName || 'Not Available'}
                        </p>
                        <p className="text-sm text-orange-600 font-semibold">Order Creator</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Transaction ID - Highlighted */}
                <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-5 border-2 border-orange-200">
                  <div className="flex items-center gap-2 mb-3">
                    <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                    <p className="text-sm font-bold text-orange-700 uppercase tracking-wide">Transaction Reference ID</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-orange-300">
                    <p className="text-base font-mono font-bold text-gray-900 break-all select-all">
                      {transactionModal.transaction.transactionRef}
                    </p>
                  </div>
                  <p className="text-xs text-orange-600 mt-2 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                      <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                    </svg>
                    Click to select and copy
                  </p>
                </div>

                {/* Amount Info */}
                <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-4 border-2 border-orange-200">
                  <p className="text-xs font-semibold text-orange-700 uppercase tracking-wide mb-2">Transaction Amount</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-orange-600">
                      {transactionModal.transaction.amount.toFixed(2)}
                    </span>
                    <span className="text-lg font-bold text-orange-600/70">ብር</span>
                  </div>
                  {transactionModal.transaction.vatAmount && transactionModal.transaction.vatAmount > 0 && (
                    <div className="mt-3 pt-3 border-t border-orange-200">
                      <div className="flex justify-between text-sm">
                        <span className="text-orange-700 font-medium">Base Amount:</span>
                        <span className="font-bold text-gray-900">{(transactionModal.transaction.amountBeforeVat || 0).toFixed(2)} ብር</span>
                      </div>
                      <div className="flex justify-between text-sm mt-1">
                        <span className="text-orange-700 font-medium">VAT ({transactionModal.transaction.vatRate}%):</span>
                        <span className="font-bold text-orange-600">{transactionModal.transaction.vatAmount.toFixed(2)} ብር</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3 border-t border-gray-200">
                <button
                  onClick={() => setTransactionModal({ isOpen: false, transaction: null })}
                  className="px-5 py-2.5 rounded-lg border-2 border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-100 transition-all"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(transactionModal.transaction.transactionRef || '');
                    // You could add a toast notification here
                  }}
                  className="px-5 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm transition-all flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                    <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                  </svg>
                  Copy Transaction ID
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FinancePage;

