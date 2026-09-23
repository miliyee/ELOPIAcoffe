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

  // Define unique color schemes for each button
  const buttonColors: Record<string, {
    active: { from: string; via: string; to: string; text: string; shadow: string };
    inactive: { bg: string; text: string; hoverBg: string; hoverText: string };
  }> = {
    '/dashboard': {
      active: { from: 'from-blue-500', via: 'via-blue-600', to: 'to-indigo-600', text: 'from-blue-600 to-indigo-600', shadow: 'shadow-blue-500/50' },
      inactive: { bg: 'bg-blue-50', text: 'text-blue-600', hoverBg: 'group-hover:bg-blue-100', hoverText: 'group-hover:text-blue-700' }
    },
    '/waiter': {
      active: { from: 'from-emerald-500', via: 'via-green-600', to: 'to-teal-600', text: 'from-emerald-600 to-teal-600', shadow: 'shadow-emerald-500/50' },
      inactive: { bg: 'bg-emerald-50', text: 'text-emerald-600', hoverBg: 'group-hover:bg-emerald-100', hoverText: 'group-hover:text-emerald-700' }
    },
    '/tables': {
      active: { from: 'from-purple-500', via: 'via-purple-600', to: 'to-pink-600', text: 'from-purple-600 to-pink-600', shadow: 'shadow-purple-500/50' },
      inactive: { bg: 'bg-purple-50', text: 'text-purple-600', hoverBg: 'group-hover:bg-purple-100', hoverText: 'group-hover:text-purple-700' }
    },
    '/menu-management': {
      active: { from: 'from-orange-500', via: 'via-amber-600', to: 'to-yellow-600', text: 'from-orange-600 to-yellow-600', shadow: 'shadow-orange-500/50' },
      inactive: { bg: 'bg-orange-50', text: 'text-orange-600', hoverBg: 'group-hover:bg-orange-100', hoverText: 'group-hover:text-orange-700' }
    },
    '/browse-menu': {
      active: { from: 'from-orange-500', via: 'via-amber-600', to: 'to-yellow-600', text: 'from-orange-600 to-yellow-600', shadow: 'shadow-orange-500/50' },
      inactive: { bg: 'bg-orange-50', text: 'text-orange-600', hoverBg: 'group-hover:bg-orange-100', hoverText: 'group-hover:text-orange-700' }
    },
    '/orders': {
      active: { from: 'from-rose-500', via: 'via-red-600', to: 'to-pink-600', text: 'from-rose-600 to-pink-600', shadow: 'shadow-rose-500/50' },
      inactive: { bg: 'bg-rose-50', text: 'text-rose-600', hoverBg: 'group-hover:bg-rose-100', hoverText: 'group-hover:text-rose-700' }
    },
    '/kitchen': {
      active: { from: 'from-red-500', via: 'via-orange-600', to: 'to-amber-600', text: 'from-red-600 to-amber-600', shadow: 'shadow-red-500/50' },
      inactive: { bg: 'bg-red-50', text: 'text-red-600', hoverBg: 'group-hover:bg-red-100', hoverText: 'group-hover:text-red-700' }
    },
    '/cashier': {
      active: { from: 'from-cyan-500', via: 'via-sky-600', to: 'to-blue-600', text: 'from-cyan-600 to-blue-600', shadow: 'shadow-cyan-500/50' },
      inactive: { bg: 'bg-cyan-50', text: 'text-cyan-600', hoverBg: 'group-hover:bg-cyan-100', hoverText: 'group-hover:text-cyan-700' }
    },
    '/finance': {
      active: { from: 'from-green-500', via: 'via-emerald-600', to: 'to-teal-600', text: 'from-green-600 to-teal-600', shadow: 'shadow-green-500/50' },
      inactive: { bg: 'bg-green-50', text: 'text-green-600', hoverBg: 'group-hover:bg-green-100', hoverText: 'group-hover:text-green-700' }
    },
    '/expense': {
      active: { from: 'from-amber-500', via: 'via-orange-600', to: 'to-red-600', text: 'from-amber-600 to-red-600', shadow: 'shadow-amber-500/50' },
      inactive: { bg: 'bg-amber-50', text: 'text-amber-600', hoverBg: 'group-hover:bg-amber-100', hoverText: 'group-hover:text-amber-700' }
    },
    '/account': {
      active: { from: 'from-indigo-500', via: 'via-violet-600', to: 'to-purple-600', text: 'from-indigo-600 to-purple-600', shadow: 'shadow-indigo-500/50' },
      inactive: { bg: 'bg-indigo-50', text: 'text-indigo-600', hoverBg: 'group-hover:bg-indigo-100', hoverText: 'group-hover:text-indigo-700' }
    },
    '/attendance': {
      active: { from: 'from-lime-500', via: 'via-green-600', to: 'to-emerald-600', text: 'from-lime-600 to-emerald-600', shadow: 'shadow-lime-500/50' },
      inactive: { bg: 'bg-lime-50', text: 'text-lime-600', hoverBg: 'group-hover:bg-lime-100', hoverText: 'group-hover:text-lime-700' }
    },
    '/robot': {
      active: { from: 'from-violet-500', via: 'via-fuchsia-600', to: 'to-pink-600', text: 'from-violet-600 to-pink-600', shadow: 'shadow-violet-500/50' },
      inactive: { bg: 'bg-violet-50', text: 'text-violet-600', hoverBg: 'group-hover:bg-violet-100', hoverText: 'group-hover:text-violet-700' }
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
      {/* Bottom Navigation Bar - Professional & Attractive with Unique Colors */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-gray-100 shadow-2xl backdrop-blur-lg z-40">
        <div className="flex items-center justify-between h-20 max-w-full px-1">
          {/* Navigation Items */}
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = location.pathname.startsWith(item.path);
            const colors = buttonColors[item.path] || buttonColors['/dashboard']; // Fallback to dashboard colors
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={clsx(
                  'flex-1 h-full flex flex-col items-center justify-center gap-1.5 transition-all duration-300 ease-in-out relative group mx-0.5',
                  'hover:scale-105 active:scale-95'
                )}
              >
                {/* Active indicator bar with unique color */}
                {isActive && (
                  <div className={clsx(
                    'absolute top-0 left-1/2 -translate-x-1/2 w-12 h-1 rounded-b-full shadow-lg',
                    `bg-gradient-to-r ${colors.active.from} ${colors.active.via} ${colors.active.to}`
                  )} />
                )}
                
                {/* Icon container with gradient/colored background */}
                <div className={clsx(
                  'relative p-2.5 rounded-xl transition-all duration-300 shadow-md',
                  isActive
                    ? `bg-gradient-to-br ${colors.active.from} ${colors.active.via} ${colors.active.to} shadow-lg ${colors.active.shadow}`
                    : `${colors.inactive.bg} ${colors.inactive.hoverBg} group-hover:shadow-lg`
                )}>
                  <IconComponent 
                    size={22} 
                    className={clsx(
                      'transition-colors duration-300',
                      isActive 
                        ? 'text-white drop-shadow-md' 
                        : `${colors.inactive.text} ${colors.inactive.hoverText}`
                    )}
                  />
                  
                  {/* Animated dot indicator with matching color */}
                  {isActive && (
                    <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-white rounded-full animate-pulse shadow-lg" />
                  )}
                </div>
                
                {/* Label with unique gradient text */}
                <span className={clsx(
                  'text-xs font-semibold text-center truncate px-1 transition-all duration-300',
                  isActive 
                    ? `text-transparent bg-clip-text bg-gradient-to-r ${colors.active.text}` 
                    : `${colors.inactive.text} ${colors.inactive.hoverText} font-medium`
                )}>
                  {item.label}
                </span>
                
                {/* Hover glow effect with matching color */}
                <div className={clsx(
                  'absolute inset-0 rounded-xl transition-opacity duration-300',
                  isActive 
                    ? 'opacity-0' 
                    : `opacity-0 group-hover:opacity-100 ${colors.inactive.bg}`
                )} />
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default BottomNavigation;
