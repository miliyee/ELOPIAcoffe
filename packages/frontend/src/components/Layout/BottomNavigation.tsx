import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import clsx from 'clsx';
import {
  DashboardIcon,
  MenuIcon,
  OrdersIcon,
  KitchenIcon,
  FinanceIcon,
  TablesIcon,
  LogoutIcon,
  RequestsIcon,
  CreateOrderIcon,
  PaymentsIcon,
  KitchenOrdersIcon,
  WaiterIcon,
  AccountIcon,
  CashierIcon,
  ExpenseIcon,
  AttendanceIcon,
  RobotIcon,
} from '../Icons';

const BottomNavigation: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const location = useLocation();
  const navigate = useNavigate();

  if (!user) return null;

  // ELOPIA Coffee Theme - Professional Colors Inspired by Logo
  const buttonColors: Record<string, {
    active: { from: string; via: string; to: string; text: string; shadow: string };
    inactive: { bg: string; text: string; hoverBg: string; hoverText: string };
  }> = {
    '/dashboard': {
      active: { from: 'from-coffee-600', via: 'via-coffee-500', to: 'to-coffee-400', text: 'from-coffee-600 to-coffee-400', shadow: 'shadow-coffee-600/50' },
      inactive: { bg: 'bg-coffee-50', text: 'text-coffee-600', hoverBg: 'group-hover:bg-coffee-100', hoverText: 'group-hover:text-coffee-700' }
    },
    '/waiter': {
      active: { from: 'from-leaf-600', via: 'via-leaf-500', to: 'to-leaf-400', text: 'from-leaf-600 to-leaf-400', shadow: 'shadow-leaf-500/50' },
      inactive: { bg: 'bg-leaf-50', text: 'text-leaf-600', hoverBg: 'group-hover:bg-leaf-100', hoverText: 'group-hover:text-leaf-700' }
    },
    '/tables': {
      active: { from: 'from-coffee-700', via: 'via-leaf-600', to: 'to-leaf-500', text: 'from-coffee-700 to-leaf-500', shadow: 'shadow-coffee-700/50' },
      inactive: { bg: 'bg-coffee-100', text: 'text-coffee-700', hoverBg: 'group-hover:bg-coffee-200', hoverText: 'group-hover:text-coffee-800' }
    },
    '/menu-management': {
      active: { from: 'from-coffee-500', via: 'via-coffee-400', to: 'to-coffee-300', text: 'from-coffee-500 to-coffee-300', shadow: 'shadow-coffee-500/50' },
      inactive: { bg: 'bg-coffee-100', text: 'text-coffee-500', hoverBg: 'group-hover:bg-coffee-200', hoverText: 'group-hover:text-coffee-600' }
    },
    '/browse-menu': {
      active: { from: 'from-coffee-500', via: 'via-coffee-400', to: 'to-coffee-300', text: 'from-coffee-500 to-coffee-300', shadow: 'shadow-coffee-500/50' },
      inactive: { bg: 'bg-coffee-100', text: 'text-coffee-500', hoverBg: 'group-hover:bg-coffee-200', hoverText: 'group-hover:text-coffee-600' }
    },
    '/orders': {
      active: { from: 'from-cherry-600', via: 'via-cherry-500', to: 'to-cherry-400', text: 'from-cherry-600 to-cherry-400', shadow: 'shadow-cherry-600/50' },
      inactive: { bg: 'bg-cherry-50', text: 'text-cherry-600', hoverBg: 'group-hover:bg-cherry-100', hoverText: 'group-hover:text-cherry-700' }
    },
    '/kitchen': {
      active: { from: 'from-cherry-700', via: 'via-cherry-600', to: 'to-cherry-500', text: 'from-cherry-700 to-cherry-500', shadow: 'shadow-cherry-700/50' },
      inactive: { bg: 'bg-cherry-100', text: 'text-cherry-700', hoverBg: 'group-hover:bg-cherry-200', hoverText: 'group-hover:text-cherry-800' }
    },
    '/cashier': {
      active: { from: 'from-leaf-500', via: 'via-coffee-500', to: 'to-coffee-400', text: 'from-leaf-500 to-coffee-400', shadow: 'shadow-leaf-500/50' },
      inactive: { bg: 'bg-leaf-100', text: 'text-leaf-700', hoverBg: 'group-hover:bg-leaf-200', hoverText: 'group-hover:text-leaf-800' }
    },
    '/finance': {
      active: { from: 'from-leaf-600', via: 'via-leaf-500', to: 'to-leaf-400', text: 'from-leaf-600 to-leaf-400', shadow: 'shadow-leaf-600/50' },
      inactive: { bg: 'bg-leaf-50', text: 'text-leaf-700', hoverBg: 'group-hover:bg-leaf-100', hoverText: 'group-hover:text-leaf-800' }
    },
    '/expense': {
      active: { from: 'from-coffee-600', via: 'via-cherry-600', to: 'to-cherry-500', text: 'from-coffee-600 to-cherry-500', shadow: 'shadow-coffee-600/50' },
      inactive: { bg: 'bg-coffee-100', text: 'text-coffee-600', hoverBg: 'group-hover:bg-coffee-200', hoverText: 'group-hover:text-coffee-700' }
    },
    '/account': {
      active: { from: 'from-coffee-700', via: 'via-coffee-600', to: 'to-coffee-500', text: 'from-coffee-700 to-coffee-500', shadow: 'shadow-coffee-700/50' },
      inactive: { bg: 'bg-coffee-100', text: 'text-coffee-700', hoverBg: 'group-hover:bg-coffee-200', hoverText: 'group-hover:text-coffee-800' }
    },
    '/attendance': {
      active: { from: 'from-leaf-500', via: 'via-leaf-400', to: 'to-leaf-300', text: 'from-leaf-500 to-leaf-300', shadow: 'shadow-leaf-500/50' },
      inactive: { bg: 'bg-leaf-100', text: 'text-leaf-600', hoverBg: 'group-hover:bg-leaf-200', hoverText: 'group-hover:text-leaf-700' }
    },
    '/robot': {
      active: { from: 'from-coffee-600', via: 'via-leaf-600', to: 'to-cherry-600', text: 'from-coffee-600 to-cherry-600', shadow: 'shadow-coffee-600/50' },
      inactive: { bg: 'bg-coffee-50', text: 'text-coffee-600', hoverBg: 'group-hover:bg-coffee-100', hoverText: 'group-hover:text-coffee-700' }
    },
  };

  const getMenuItems = () => {
    const roleMenus: Record<string, any[]> = {
      admin: [
        { path: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
        { path: '/waiter', label: 'Waiter', icon: WaiterIcon },
        { path: '/tables', label: 'Tables', icon: TablesIcon },
        { path: '/menu-management', label: 'Menu Mgmt', icon: MenuIcon },
        { path: '/orders', label: 'Orders', icon: OrdersIcon },
        { path: '/kitchen', label: 'Kitchen', icon: KitchenIcon },
        { path: '/cashier', label: 'Cashier', icon: CashierIcon },
        { path: '/expense', label: 'Expense', icon: ExpenseIcon },
        { path: '/finance', label: 'Finance', icon: FinanceIcon },
        { path: '/attendance', label: 'Attendance', icon: AttendanceIcon },
        { path: '/robot', label: 'Robot', icon: RobotIcon },
        { path: '/account', label: 'Account', icon: AccountIcon },
      ],
      waiter: [
        { path: '/waiter', label: 'Waiter', icon: WaiterIcon },
      ],
      kitchen: [
        { path: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
        { path: '/kitchen', label: 'Kitchen Orders', icon: KitchenOrdersIcon },
      ],
      finance: [
        { path: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
        { path: '/cashier', label: 'Cashier', icon: CashierIcon },
        { path: '/expense', label: 'Expense', icon: ExpenseIcon },
        { path: '/finance', label: 'Finance', icon: FinanceIcon },
      ],
      public: [
        { path: '/browse-menu', label: 'Menu', icon: MenuIcon },
        { path: '/orders', label: 'My Orders', icon: OrdersIcon },
      ],
    };

    return roleMenus[user.role] || [];
  };

  const menuItems = getMenuItems();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Bottom Navigation - Compact Mobile Design with Coffee Theme */}
      <nav className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-coffee-50 via-white to-coffee-50 border-t-2 border-coffee-200 shadow-elopia-lg z-40">
        <div className="flex items-center justify-around h-14 max-w-full px-0.5">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = location.pathname.startsWith(item.path);
            const colors = buttonColors[item.path] || buttonColors['/dashboard'];
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className="flex-1 h-full flex flex-col items-center justify-center gap-0.5 transition-all duration-200 relative active:scale-95"
              >
                {/* Active indicator */}
                {isActive && (
                  <div className={clsx(
                    'absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-b',
                    `bg-gradient-to-r ${colors.active.from} ${colors.active.to}`
                  )} />
                )}
                
                {/* Icon */}
                <div className={clsx(
                  'p-1.5 rounded-lg transition-all',
                  isActive
                    ? `bg-gradient-to-br ${colors.active.from} ${colors.active.to}`
                    : colors.inactive.bg
                )}>
                  <IconComponent 
                    size={18} 
                    className={isActive ? 'text-white' : colors.inactive.text}
                  />
                </div>
                
                {/* Label */}
                <span className={clsx(
                  'text-[10px] font-medium truncate max-w-full px-0.5',
                  isActive ? colors.inactive.text : 'text-gray-500'
                )}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default BottomNavigation;
