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

  // Professional Brown Color Theme for All Buttons
  const brownTheme = {
    active: {
      bg: 'bg-gradient-to-br from-orange-700 via-orange-600 to-orange-500',
      text: 'text-white',
      border: 'border-orange-600',
      indicator: 'bg-orange-600'
    },
    inactive: {
      bg: 'bg-orange-50',
      text: 'text-orange-800',
      hoverBg: 'hover:bg-orange-100',
      hoverText: 'hover:text-orange-900'
    }
  };

  const getMenuItems = () => {
    const roleMenus: Record<string, any[]> = {
      admin: [
        { path: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
        { path: '/waiter', label: 'Waiter', icon: WaiterIcon },
        { path: '/tables', label: 'Tables', icon: TablesIcon },
        { path: '/menu-management', label: 'Menu Mgmt', icon: MenuIcon },
        { path: '/orders', label: 'Orders', icon: OrdersIcon },
        { path: '/kitchen', label: '1st Kitchen', icon: KitchenIcon },
        { path: '/kitchen2', label: '2nd Kitchen', icon: KitchenIcon },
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
        { 
          path: user.assignedKitchen === 'kitchen2' ? '/kitchen2' : '/kitchen', 
          label: user.assignedKitchen === 'kitchen2' ? '2nd Kitchen' : '1st Kitchen', 
          icon: KitchenOrdersIcon 
        },
      ],
      cashier: [
        { path: '/cashier', label: 'Cashier', icon: CashierIcon },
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

  // Show logout button for non-admin users (waiter, kitchen, cashier, finance)
  const showLogoutButton = user.role !== 'admin';

  return (
    <>
      {/* Bottom Navigation - Responsive Flexible Design with Brown Theme */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-orange-200 shadow-lg z-40">
        <div className="flex items-center h-16 sm:h-14 max-w-full">
          {/* Menu Items - Flexible Section */}
          <div className="flex items-center flex-1 overflow-x-auto scrollbar-hide">
            <div className="flex items-center justify-around w-full min-w-fit">
              {menuItems.map((item) => {
                const IconComponent = item.icon;
                const isActive = location.pathname.startsWith(item.path);
                
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className="flex flex-col items-center justify-center gap-1 flex-1 min-w-[70px] max-w-[120px] h-full transition-all duration-200 relative active:scale-95 px-2"
                  >
                    {/* Active indicator */}
                    {isActive && (
                      <div className={clsx(
                        'absolute top-0 left-1/2 -translate-x-1/2 w-12 h-1 rounded-b',
                        brownTheme.active.indicator
                      )} />
                    )}
                    
                    {/* Icon Container */}
                    <div className={clsx(
                      'p-2 rounded-lg transition-all duration-200',
                      isActive
                        ? brownTheme.active.bg
                        : clsx(brownTheme.inactive.bg, brownTheme.inactive.hoverBg)
                    )}>
                      <IconComponent 
                        size={18}
                        className={isActive ? brownTheme.active.text : brownTheme.inactive.text}
                      />
                    </div>
                    
                    {/* Label */}
                    <span className={clsx(
                      'text-[10px] sm:text-[11px] font-medium truncate w-full text-center leading-tight',
                      isActive ? brownTheme.inactive.text : 'text-gray-500'
                    )}>
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Logout Button - Right End (Only for non-admin users) */}
          {showLogoutButton && (
            <button
              onClick={handleLogout}
              className="flex-shrink-0 h-full px-4 flex flex-col items-center justify-center gap-1 transition-all duration-200 active:scale-95 hover:bg-red-50 border-l-2 border-orange-200"
              title="Logout"
            >
              {/* Icon Container */}
              <div className="p-1.5 rounded-md bg-red-50 hover:bg-red-100 transition-all duration-200">
                <LogoutIcon 
                  size={16}
                  className="text-red-600"
                />
              </div>
              
              {/* Label */}
              <span className="text-[9px] sm:text-[10px] font-medium text-red-600 leading-tight whitespace-nowrap">
                Exit
              </span>
            </button>
          )}
        </div>
      </nav>
      
      {/* Hide scrollbar globally for navigation */}
      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </>
  );
};

export default BottomNavigation;
