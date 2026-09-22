import { useEffect, useRef } from 'react';
import { useAuthStore } from '../store/authStore';

/**
 * Hook to handle inactivity timeout for waiter users
 * Logs out user if inactive for specified duration (default: 1 minute)
 */
export const useInactivityTimeout = (timeoutMs: number = 60000) => {
  const { user, logout } = useAuthStore((state) => ({
    user: state.user,
    logout: state.logout,
  }));

  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  const resetInactivityTimer = () => {
    // Clear existing timer
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
    }

    // Only set timer for waiter users
    if (user?.role === 'waiter') {
      inactivityTimerRef.current = setTimeout(() => {
        console.log('[INACTIVITY] Waiter session timeout - logging out');
        logout();
      }, timeoutMs);
    }
  };

  useEffect(() => {
    // Reset timer on mount or when user changes
    resetInactivityTimer();

    // Track user activity
    const handleActivity = () => {
      resetInactivityTimer();
    };

    // Listen for user interactions
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach((event) => {
      document.addEventListener(event, handleActivity);
    });

    // Cleanup
    return () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
      events.forEach((event) => {
        document.removeEventListener(event, handleActivity);
      });
    };
  }, [user?.role, timeoutMs, logout]);
};
