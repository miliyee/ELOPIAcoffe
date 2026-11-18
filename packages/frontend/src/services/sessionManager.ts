/**
 * Session Manager
 * Tracks user activity and maintains session persistence
 * Auto-logout after 3 hours of inactivity
 */

import { useAuthStore } from '../store/authStore';

let activityCheckInterval: NodeJS.Timeout | null = null;
let lastActivityUpdate = 0;
const UPDATE_THROTTLE = 60000; // Update every 60 seconds max

/**
 * Update last activity timestamp
 * Throttled to prevent excessive localStorage writes
 */
const updateActivity = () => {
  const now = Date.now();
  
  // Throttle updates to once per minute
  if (now - lastActivityUpdate < UPDATE_THROTTLE) {
    return;
  }
  
  lastActivityUpdate = now;
  useAuthStore.getState().updateLastActivity();
};

/**
 * Activity event handlers
 */
const activityEvents = [
  'mousedown',
  'mousemove',
  'keypress',
  'scroll',
  'touchstart',
  'click',
];

/**
 * Start tracking user activity
 */
export const startSessionManager = () => {
  // Stop any existing tracking
  stopSessionManager();
  
  console.log('[SESSION MANAGER] Started tracking user activity');
  
  // Add activity listeners
  activityEvents.forEach((event) => {
    window.addEventListener(event, updateActivity, { passive: true });
  });
  
  // Check session validity every minute
  activityCheckInterval = setInterval(() => {
    const isAuthenticated = useAuthStore.getState().isAuthenticated();
    
    if (!isAuthenticated) {
      console.log('[SESSION MANAGER] Session invalid, stopping tracker');
      stopSessionManager();
    }
  }, 60000); // Check every minute
  
  // Initial activity update
  updateActivity();
};

/**
 * Stop tracking user activity
 */
export const stopSessionManager = () => {
  console.log('[SESSION MANAGER] Stopped tracking user activity');
  
  // Remove activity listeners
  activityEvents.forEach((event) => {
    window.removeEventListener(event, updateActivity);
  });
  
  // Clear interval
  if (activityCheckInterval) {
    clearInterval(activityCheckInterval);
    activityCheckInterval = null;
  }
};

/**
 * Check if session is still valid
 * Returns time remaining in minutes
 */
export const getSessionTimeRemaining = (): number => {
  try {
    const lastActivity = localStorage.getItem('auth_last_activity');
    if (!lastActivity) return 0;
    
    const lastActivityTime = parseInt(lastActivity, 10);
    const now = Date.now();
    const SESSION_TIMEOUT = 3 * 60 * 60 * 1000; // 3 hours
    const timeDiff = now - lastActivityTime;
    const remaining = SESSION_TIMEOUT - timeDiff;
    
    return Math.max(0, Math.floor(remaining / 1000 / 60));
  } catch (err) {
    return 0;
  }
};
