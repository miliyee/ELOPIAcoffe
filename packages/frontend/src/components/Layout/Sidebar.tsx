import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import clsx from 'clsx';

const Sidebar: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (!user) return null;

  const getMenuItems = () => {
    const baseItems = [
      { path: '/dashboard', label: 'Dashboard', roles: ['admin', 'waiter', 'host', 'kitchen', 'finance'] },
    ];

    const roleMenus: Record<string, any[]> = {
      admin: [
        { path: '/tables', label: 'Tables' },
        { path: '/menu-management', label: 'Menu Management' },
        { path: '/menu', label: 'Menu' },
        { path: '/orders', label: 'Orders' },
        { path: '/users', label: 'Users' },
        { path: '/kitchen', label: 'Kitchen' },
        { path: '/finance', label: 'Finance' },
        { path: '/feedback', label: 'Feedback' },
        { path: '/analytics', label: 'Analytics' },
        { path: '/audit', label: 'Audit Logs' },
        { path: '/settings', label: 'Settings' },
      ],
      waiter: [
        { path: '/tables', label: 'My Tables' },
        { path: '/orders', label: 'Orders' },
        { path: '/waiter-requests', label: 'Requests' },
      ],
      host: [
        { path: '/tables', label: 'Tables' },
        { path: '/orders', label: 'Create Order' },
      ],
      kitchen: [
        { path: '/kitchen/tickets', label: 'Kitchen Orders' },
        { path: '/kitchen/preparing', label: 'Preparing' },
        { path: '/kitchen/ready', label: 'Ready' },
      ],
      finance: [
        { path: '/finance/payments', label: 'Payments' },
        { path: '/finance/reports', label: 'Reports' },
        { path: '/finance/total-asset', label: 'Total Asset' },
      ],
    };

    return [...baseItems, ...(roleMenus[user.role] || [])];
  };

  const menuItems = getMenuItems();

  return (
    <aside className="w-64 bg-primary-700 text-white h-screen fixed left-0 top-0 overflow-y-auto">
      {/* Logo */}
      <div className="p-6 border-b border-primary-600">
        <Link to="/dashboard" className="text-2xl font-bold">
          <span className="text-primary-300">RMS</span>
        </Link>
        <p className="text-xs text-primary-300 mt-1">{user.firstName} {user.lastName}</p>
        <p className="text-xs text-primary-400">{user.role.toUpperCase()}</p>
      </div>

      {/* Navigation */}
      <nav className="p-4">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={clsx(
              'block px-4 py-3 rounded-lg mb-2 transition-colors duration-200',
              location.pathname.startsWith(item.path)
                ? 'bg-primary-600 text-white'
                : 'text-primary-100 hover:bg-primary-600'
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Footer */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-primary-600">
        <button
          onClick={() => {
            // Logout logic here
          }}
          className="w-full text-left px-4 py-2 text-primary-100 hover:bg-primary-600 rounded-lg transition-colors"
        >
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
