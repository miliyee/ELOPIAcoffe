import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { MenuProvider } from './contexts/MenuContext';
import { OrderProvider } from './contexts/OrderContext';
import { FinanceProvider } from './contexts/FinanceContext';
import { ExpenseProvider } from './contexts/ExpenseContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { useInactivityTimeout } from './hooks/useInactivityTimeout';
import { startSessionManager, stopSessionManager } from './services/sessionManager';

// Pages
import LoginPage from './pages/LoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import DashboardPage from './pages/DashboardPage';
import TablesPage from './pages/TablesPage';
import MenuPage from './pages/MenuPage';
import CustomerMenuPage from './pages/CustomerMenuPage';
import MenuManagementPage from './pages/MenuManagementPage';
import OrdersPage from './pages/OrdersPage';
import KitchenPage from './pages/KitchenPage';
import Kitchen2Page from './pages/Kitchen2Page';
import FinancePage from './pages/FinancePage';
import ExpensePage from './pages/ExpensePage';
import SettingsPage from './pages/SettingsPage';
import CashierPage from './pages/CashierPage';
import CustomersPage from './pages/CustomersPage';
import WaiterPage from './pages/WaiterPage';
import AccountPage from './pages/AccountPage';
import AttendancePage from './pages/AttendancePage';
import RobotPage from './pages/RobotPage';
import TableLinkPage from './pages/TableLinkPage';
import AccessExpiredPage from './pages/AccessExpiredPage';
import LinkRedirectPage from './pages/LinkRedirectPage';
import DebugPage from './pages/DebugPage';
import TestOrderChangePage from './pages/TestOrderChangePage';
import { TestReadyOrdersPage } from './pages/TestReadyOrders';

// Components
import BottomNavigation from './components/Layout/BottomNavigation';
import ProtectedRoute from './components/ProtectedRoute';

const AppContent: React.FC = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated());
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  // Start session manager when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      console.log('[APP] Starting session manager (3-hour timeout)');
      startSessionManager();
    } else {
      console.log('[APP] Stopping session manager');
      stopSessionManager();
    }
    
    return () => {
      stopSessionManager();
    };
  }, [isAuthenticated]);

  // Apply inactivity timeout for waiter users (3 hours = 3 * 60 * 60 * 1000 = 10,800,000 ms)
  useInactivityTimeout(10800000);

  // Check if current route should hide bottom navigation
  const hideNavRoutes = ['/table-link', '/login', '/browse-menu', '/access-expired', '/l/', '/m/'];
  const shouldHideNav = hideNavRoutes.some(route => location.pathname.startsWith(route));

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {isAuthenticated && !shouldHideNav && <BottomNavigation />}

      <main className={isAuthenticated && !shouldHideNav ? 'flex-1 overflow-y-auto pb-14' : 'w-full flex-1 overflow-y-auto'}>
        <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />
            
            {/* Short link redirects - hide domain from address bar */}
            <Route path="/l/:linkId" element={<LinkRedirectPage />} />
            
            {/* Customer menu for QR code scans */}
            <Route path="/m/:tableData" element={<CustomerMenuPage />} />
            <Route path="/customer-menu/:tableData" element={<CustomerMenuPage />} />
            <Route path="/m/:shortCode" element={<LinkRedirectPage />} />
            
            <Route path="/table/:tableId" element={<CustomersPage />} />
            <Route path="/table-link/:tableData" element={<TableLinkPage />} />
            <Route path="/table-link/:tableId" element={<TableLinkPage />} />

            {/* Protected Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tables"
              element={
                <ProtectedRoute roles={['admin', 'waiter', 'host']}>
                  <TablesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/menu"
              element={
                <ProtectedRoute roles={['admin', 'waiter']}>
                  <MenuPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/menu-management"
              element={
                <ProtectedRoute roles={['admin']}>
                  <MenuManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/browse-menu"
              element={<CustomerMenuPage />}
            />
            <Route
              path="/access-expired"
              element={<AccessExpiredPage />}
            />
            <Route
              path="/orders"
              element={
                <ProtectedRoute roles={['admin', 'waiter', 'host']}>
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/kitchen"
              element={
                <ProtectedRoute roles={['admin', 'kitchen']}>
                  <KitchenPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/kitchen2"
              element={
                <ProtectedRoute roles={['admin', 'kitchen']}>
                  <Kitchen2Page />
                </ProtectedRoute>
              }
            />
            <Route
              path="/finance"
              element={
                <ProtectedRoute roles={['admin', 'finance']}>
                  <FinancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/expense"
              element={
                <ProtectedRoute roles={['admin', 'finance']}>
                  <ExpensePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/cashier"
              element={
                <ProtectedRoute roles={['admin', 'finance', 'cashier']}>
                  <CashierPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/waiter"
              element={
                <ProtectedRoute roles={['admin', 'waiter']}>
                  <WaiterPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AccountPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/attendance"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/robot"
              element={
                <ProtectedRoute roles={['admin']}>
                  <RobotPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute roles={['admin']}>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            <Route path="/debug" element={<DebugPage />} />
            <Route path="/test-order" element={<TestOrderChangePage />} />
            <Route path="/test-ready-orders" element={<TestReadyOrdersPage />} />

            {/* Catch all */}
            <Route path="/" element={
              isAuthenticated ? (
                user?.role === 'waiter' ? (
                  <Navigate to="/waiter" replace />
                ) : user?.role === 'kitchen' ? (
                  <Navigate to={user?.assignedKitchen === 'kitchen2' ? '/kitchen2' : '/kitchen'} replace />
                ) : user?.role === 'cashier' ? (
                  <Navigate to="/cashier" replace />
                ) : (
                  <Navigate to="/dashboard" replace />
                )
              ) : (
                <Navigate to="/login" replace />
              )
            } />
          </Routes>
        </main>
      </div>
  );
};

const App: React.FC = () => {
  return (
    <MenuProvider>
      <OrderProvider>
        <FinanceProvider>
          <ExpenseProvider>
            <SettingsProvider>
              <Router>
                <AppContent />
              </Router>
            </SettingsProvider>
          </ExpenseProvider>
        </FinanceProvider>
      </OrderProvider>
    </MenuProvider>
  );
};

export default App;
