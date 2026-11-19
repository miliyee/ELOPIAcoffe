/**
 * Professional Logout Button Component
 * Reusable across all user role pages
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

interface LogoutButtonProps {
  className?: string;
  size?: 'small' | 'medium' | 'large';
  showIcon?: boolean;
  showText?: boolean;
}

export const LogoutButton: React.FC<LogoutButtonProps> = ({ 
  className = '',
  size = 'medium',
  showIcon = true,
  showText = true
}) => {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    
    setIsLoggingOut(true);
    
    try {
      // Call logout from store (clears session, records attendance)
      logout();
      
      // Small delay for smooth transition
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Navigate to login
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('[LOGOUT] Error:', error);
      // Still navigate to login even if error
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Size configurations
  const sizeClasses = {
    small: 'px-3 py-1.5 text-xs',
    medium: 'px-4 py-2 text-sm',
    large: 'px-6 py-3 text-base'
  };

  const iconSizes = {
    small: 'w-3 h-3',
    medium: 'w-4 h-4',
    large: 'w-5 h-5'
  };

  return (
    <button
      onClick={handleLogout}
      disabled={isLoggingOut}
      className={`
        flex items-center justify-center gap-2
        bg-gradient-to-r from-red-500 to-red-600 
        hover:from-red-600 hover:to-red-700
        text-white font-semibold rounded-lg
        shadow-md hover:shadow-lg
        transition-all duration-200
        disabled:opacity-50 disabled:cursor-not-allowed
        ${sizeClasses[size]}
        ${className}
      `}
      title="Logout"
    >
      {showIcon && (
        <svg 
          className={iconSizes[size]} 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2.5} 
            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" 
          />
        </svg>
      )}
      {showText && (
        <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
      )}
    </button>
  );
};

export default LogoutButton;
