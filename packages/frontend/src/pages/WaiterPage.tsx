import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useTableStore, type WaiterCall } from '../store/tableStore';
import { useOrderContext } from '../contexts/OrderContext';
import SystemLogo from '../components/SystemLogo';
import { ElopiaLogo } from '../components/ElopiaLogo';
import clsx from 'clsx';
import { playNotificationSound, stopNotificationSound, initSoundSystem } from '../services/soundNotification';
import { playVoiceNotification, stopVoiceNotification, stopAllVoiceNotifications, initVoiceSystem } from '../services/voiceNotification';

const WaiterPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const waiterId = user?.id || '';
  
  const tables = useTableStore((state) => state.tables);
  
  // Get orders from OrderContext (API-synced)
  const { orders: contextOrders } = useOrderContext();
  const orders = contextOrders || [];
  
  // 🔥🔥🔥 FORCE AUDIO UNLOCK STATE
  const [audioUnlocked, setAudioUnlocked] = React.useState(false);
  const unlockButtonRef = React.useRef<HTMLButtonElement>(null);
  
  // 🔥🔥🔥 AUTO-CLICK UNLOCK BUTTON ON FIRST INTERACTION
  React.useEffect(() => {
    if (audioUnlocked) return;
    
    const autoUnlock = () => {
      console.log('[WAITER] 🔥 User interaction detected - auto-clicking unlock button');
      if (unlockButtonRef.current && !audioUnlocked) {
        unlockButtonRef.current.click();
      }
    };
    
    // Auto-click on ANY user interaction
    const events = ['click', 'touchstart', 'scroll', 'mousemove', 'keydown'];
    events.forEach(event => {
      document.addEventListener(event, autoUnlock, { once: true, passive: true });
    });
    
    return () => {
      events.forEach(event => {
        document.removeEventListener(event, autoUnlock);
      });
    };
  }, [audioUnlocked]);
  
  // 🔥🔥🔥 FORCE UNLOCK FUNCTION
  const forceUnlockAudio = () => {
    console.log('[WAITER] 🔥🔥🔥 UNLOCKING AUDIO NOW');
    
    // Test voice to unlock
    if ('speechSynthesis' in window) {
      try {
        const test = new SpeechSynthesisUtterance('Ready');
        test.volume = 1.0;
        test.rate = 1.2;
        test.lang = 'en-US';
        window.speechSynthesis.speak(test);
        console.log('[WAITER] ✅ Audio unlocked with test voice');
      } catch (e) {
        console.error('[WAITER] Test voice failed:', e);
      }
    }
    
    // Create AudioContext
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContext();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      gainNode.gain.value = 0.001;
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      oscillator.start(0);
      oscillator.stop(ctx.currentTime + 0.001);
      ctx.resume();
      console.log('[WAITER] ✅ AudioContext unlocked');
    } catch (e) {
      console.error('[WAITER] AudioContext failed:', e);
    }
    
    setAudioUnlocked(true);
  };
  
  // 🔥🔥🔥 ULTRA AGGRESSIVE: Listen for global ready order events
  React.useEffect(() => {
    console.log('🔥🔥🔥 [WAITER] Setting up ready order event listener, waiterId:', waiterId);
    
    const handleReadyOrder = (event: any) => {
      console.log('🔥🔥🔥 [WAITER] READY ORDER EVENT RECEIVED!', event.detail);
      
      const order = event.detail?.order;
      if (!order) {
        console.log('❌ [WAITER] No order in event detail');
        return;
      }
      
      if (!waiterId) {
        console.log('❌ [WAITER] No waiterId yet');
        return;
      }
      
      const isMyOrder = order.createdBy === waiterId;
      
      console.log('🔥🔥🔥 [WAITER] Checking order ownership:', {
        orderNumber: order.orderNumber,
        orderCreatedBy: order.createdBy,
        myWaiterId: waiterId,
        isMyOrder: isMyOrder
      });
      
      if (isMyOrder) {
        console.log('🔥🔥🔥 [WAITER] THIS IS MY ORDER! Triggering notifications...');
        
        // 🔥🔥🔥 CRITICAL FIX: REMOVE order from dismissed set when it becomes ready
        const orderId = order.id || order._id;
        setDismissedReadyOrderIds(prev => {
          const newSet = new Set(prev);
          if (newSet.has(orderId)) {
            console.log('🔥🔥🔥 [WAITER] REMOVING order from dismissed list:', orderId);
            newSet.delete(orderId);
          }
          return newSet;
        });
        
        // Force show banner
        setShowReadyBanner(true);
        console.log('✅ [WAITER] Banner shown');
        
        // 🔥🔥🔥 ULTRA AGGRESSIVE CONTINUOUS VOICE: Uses setInterval for guaranteed repeat
        try {
          const kitchenNumber = order.assignedKitchen === 'kitchen2' ? '2' : '1';
          const voiceMessage = `Order ready from Kitchen ${kitchenNumber}`;
          
          console.log('🔥🔥🔥 [WAITER] STARTING INFINITE CONTINUOUS VOICE:', voiceMessage);
          
          // Force unlock audio first
          if (!audioUnlocked) {
            console.log('🔥 [WAITER] Audio not unlocked, forcing unlock now...');
            forceUnlockAudio();
          }
          
          // 🔥🔥🔥 SPEAK FUNCTION - Called repeatedly by interval
          const speak = () => {
            if ('speechSynthesis' in window) {
              console.log('🔥🔊 [WAITER] Playing voice NOW:', voiceMessage);
              
              // Cancel any existing speech first
              window.speechSynthesis.cancel();
              
              const utterance = new SpeechSynthesisUtterance(voiceMessage);
              utterance.volume = 1.0;
              utterance.rate = 0.9;
              utterance.pitch = 1.0;
              utterance.lang = 'en-US';
              
              utterance.onstart = () => console.log('🔥 [WAITER] ✅ Voice STARTED');
              utterance.onend = () => console.log('🔥 [WAITER] ✅ Voice ENDED');
              utterance.onerror = (e) => console.error('🔥 [WAITER] ❌ Voice ERROR:', e);
              
              window.speechSynthesis.speak(utterance);
            }
          };
          
          // 🔥 Play immediately first time
          speak();
          
          // 🔥🔥🔥 CONTINUOUS LOOP: setInterval plays every 5 seconds FOREVER
          const intervalId = setInterval(() => {
            console.log('🔥🔥🔥 [WAITER] INTERVAL TICK - Playing voice again...');
            speak();
          }, 5000); // Play every 5 seconds
          
          // Store interval ID globally so we can clear it
          (window as any).readyOrderVoiceInterval = intervalId;
          
          console.log('✅✅✅ [WAITER] INFINITE VOICE LOOP STARTED! Interval ID:', intervalId);
        } catch (e) {
          console.error('❌ [WAITER] Voice error:', e);
        }
        
        // Show browser notification if permitted
        if ('Notification' in window) {
          console.log('[WAITER] Notification permission:', Notification.permission);
          if (Notification.permission === 'granted') {
            try {
              const kitchenNumber = order.assignedKitchen === 'kitchen2' ? '2' : '1';
              new Notification('Order Ready!', {
                body: `Order ${order.orderNumber} ready from Kitchen ${kitchenNumber}`,
                icon: '/elopia-logo.png',
                tag: order.id || order._id,
                requireInteraction: true
              });
              console.log('✅ [WAITER] Browser notification shown');
            } catch (e) {
              console.error('❌ [WAITER] Browser notification error:', e);
            }
          }
        }
        
        // Force re-render
        setForceUpdate(prev => prev + 1);
        console.log('✅ [WAITER] Force update triggered');
      } else {
        console.log('⏭️ [WAITER] Not my order, skipping');
      }
    };
    
    // Listen for ready order events
    console.log('🔥🔥🔥 [WAITER] Adding event listener for ORDER_BECAME_READY');
    window.addEventListener('ORDER_BECAME_READY', handleReadyOrder as EventListener);
    
    return () => {
      console.log('[WAITER] Removing ready order event listener');
      window.removeEventListener('ORDER_BECAME_READY', handleReadyOrder as EventListener);
    };
  }, [waiterId]);
  
  // Request notification permission on mount
  React.useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        console.log('[WAITER] Notification permission:', permission);
      });
    }
  }, []);
  
  const [activeTab, setActiveTab] = React.useState<'calls' | 'orders'>('calls');
  const [activeCall, setActiveCall] = React.useState<WaiterCall | null>(null);
  const [showNotificationPanel, setShowNotificationPanel] = React.useState(false);
  const [notifications, setNotifications] = React.useState<Array<{
    id: string;
    message: string;
    timestamp: Date;
    type: 'call' | 'order-ready';
  }>>([]);
  
  // Initialize sound system on mount
  React.useEffect(() => {
    console.log('[WAITER] 🔥 Initializing sound and voice systems...');
    initSoundSystem();
    initVoiceSystem(); // 🔥 Initialize voice notifications
    
    // 🔥🔥🔥 ULTRA AGGRESSIVE: Force unlock audio immediately
    setTimeout(() => {
      console.log('[WAITER] 🔥 FORCING immediate audio unlock...');
      forceUnlockAudio();
    }, 100);
    
    // Try again after 1 second
    setTimeout(() => {
      if (!audioUnlocked) {
        console.log('[WAITER] 🔥 Retry audio unlock...');
        forceUnlockAudio();
      }
    }, 1000);
    
    console.log('[WAITER] Sound and voice notification systems initialized');
  }, []);
  
  // 🔥 AGGRESSIVE: Load waiter table assignments from both kitchens
  React.useEffect(() => {
    const loadAssignments = async () => {
      if (!waiterId) return;
      
      try {
        const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const apiUrl = isLocalhost ? 'http://localhost:3001' : 'https://elopiacoffe.onrender.com';
        
        console.log('[WAITER] 🔥 Loading table assignments for waiter:', waiterId);
        
        // Load Kitchen 1 assignments
        const response1 = await fetch(`${apiUrl}/api/waiter-assignments?kitchenId=kitchen1`);
        if (response1.ok) {
          const data1 = await response1.json();
          const myTables1 = data1.data?.find((a: any) => a.waiterId === waiterId)?.tableIds || [];
          setKitchen1Tables(myTables1);
          console.log('[WAITER] ✅ Kitchen 1 tables loaded:', myTables1.length);
        }
        
        // Load Kitchen 2 assignments
        const response2 = await fetch(`${apiUrl}/api/waiter-assignments?kitchenId=kitchen2`);
        if (response2.ok) {
          const data2 = await response2.json();
          const myTables2 = data2.data?.find((a: any) => a.waiterId === waiterId)?.tableIds || [];
          setKitchen2Tables(myTables2);
          console.log('[WAITER] ✅ Kitchen 2 tables loaded:', myTables2.length);
        }
        
        setAssignmentsLoaded(true);
        console.log('[WAITER] 🎯 Total assignments loaded:', 
          (kitchen1Tables.length || 0) + (kitchen2Tables.length || 0));
      } catch (error) {
        console.error('[WAITER] ❌ Error loading assignments:', error);
      }
    };
    
    loadAssignments();
    // Refresh assignments every 30 seconds
    const interval = setInterval(loadAssignments, 30000);
    return () => clearInterval(interval);
  }, [waiterId]);
  
  // Real-time sync: Poll API every 3 seconds with exponential backoff on errors
  const [waiterCalls, setWaiterCalls] = React.useState<WaiterCall[]>([]);
  const [previousCallCount, setPreviousCallCount] = React.useState(0);
  const [previousReadyCount, setPreviousReadyCount] = React.useState(0);
  const isInitialMount = React.useRef(true);
  const [forceUpdate, setForceUpdate] = React.useState(0);
  const [showReadyBanner, setShowReadyBanner] = React.useState(false); // Start hidden, will show only for new orders
  const [pollingInterval, setPollingInterval] = React.useState(5000); // Start with 5 seconds (reduced server load)
  
  // 🔥 AGGRESSIVE: Waiter assignments state
  const [kitchen1Tables, setKitchen1Tables] = React.useState<string[]>([]);
  const [kitchen2Tables, setKitchen2Tables] = React.useState<string[]>([]);
  const [assignmentsLoaded, setAssignmentsLoaded] = React.useState(false);
  
  const [readyNotifications, setReadyNotifications] = React.useState<Array<{
    id: string;
    orderId: string;
    orderNumber: string;
    tableNumber: string;
    items: string;
    itemCount: number;
    status: 'pending' | 'acknowledged';
    waiterId: string | null;
    createdAt: string;
  }>>([]);
  // CRITICAL FIX: Store dismissed orders per SESSION, not localStorage
  // This prevents cross-device sync issues where dismissing on device A affects device B
  const [dismissedReadyOrderIds, setDismissedReadyOrderIds] = React.useState<Set<string>>(new Set());
  const lastAlertedNotificationIds = React.useRef<Set<string>>(new Set());
  
  // 🔥🔥🔥 AGGRESSIVE: Listen for ORDER_COMPLETED events from kitchen and stop audio INSTANTLY
  React.useEffect(() => {
    const handleOrderCompleted = (event: any) => {
      const { orderId, orderNumber } = event.detail || {};
      console.log('🔥🔥🔥 [WAITER] ORDER_COMPLETED event received from kitchen!', { orderId, orderNumber });
      
      // 🔥 FORCE STOP ALL AUDIO IMMEDIATELY without waiting for status update
      console.log('[WAITER] 🔥🔥🔥 FORCE STOPPING CONTINUOUS AUDIO - Kitchen marked order complete');
      
      // 1. Clear the setInterval immediately
      if ((window as any).readyOrderVoiceInterval) {
        const intervalId = (window as any).readyOrderVoiceInterval;
        clearInterval(intervalId);
        (window as any).readyOrderVoiceInterval = null;
        console.log('[WAITER] ✅ Cleared interval:', intervalId);
      }
      
      // 2. Cancel ALL speech synthesis immediately
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        console.log('[WAITER] ✅ Speech synthesis cancelled');
      }
      
      // 3. Stop all voice notifications
      stopAllVoiceNotifications();
      
      // 4. Stop notification sound
      stopNotificationSound();
      
      console.log('[WAITER] ✅✅✅ ALL CONTINUOUS AUDIO FORCEFULLY STOPPED for order:', orderNumber);
      
      // Dismiss this order from banner
      if (orderId) {
        setDismissedReadyOrderIds(prev => {
          const newSet = new Set(prev);
          newSet.add(orderId);
          return newSet;
        });
        console.log('[WAITER] 🔥 AUTO-DISMISSED completed order:', orderId);
      }
    };
    
    window.addEventListener('ORDER_COMPLETED', handleOrderCompleted as EventListener);
    console.log('[WAITER] 🔥 Listening for ORDER_COMPLETED events from kitchen');
    
    return () => {
      window.removeEventListener('ORDER_COMPLETED', handleOrderCompleted as EventListener);
    };
  }, []);
  
  // 🔥🔥🔥 ULTRA AGGRESSIVE FIX: Auto-dismiss completed/paid orders from banner
  React.useEffect(() => {
    const completedOrPaidIds = orders
      .filter(o => o.status === 'completed' || o.status === 'paid')
      .map(o => o.id);
    
    if (completedOrPaidIds.length > 0) {
      // 🔥🔥🔥 FORCE STOP ALL CONTINUOUS AUDIO IMMEDIATELY when orders are completed/paid
      console.log('[WAITER] 🔥🔥🔥 FORCE STOPPING CONTINUOUS AUDIO - Orders marked completed/paid');
      
      // 1. Clear the setInterval
      if ((window as any).readyOrderVoiceInterval) {
        const intervalId = (window as any).readyOrderVoiceInterval;
        clearInterval(intervalId);
        (window as any).readyOrderVoiceInterval = null;
        console.log('[WAITER] ✅ Cleared interval:', intervalId);
      }
      
      // 2. Cancel ALL speech synthesis
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        console.log('[WAITER] ✅ Speech synthesis cancelled');
      }
      
      // 3. Stop all voice notifications
      stopAllVoiceNotifications();
      
      // 4. Stop notification sound
      stopNotificationSound();
      
      console.log('[WAITER] ✅ ALL CONTINUOUS AUDIO FORCEFULLY STOPPED for completed/paid orders');
      
      setDismissedReadyOrderIds(prev => {
        const newSet = new Set(prev);
        completedOrPaidIds.forEach(id => newSet.add(id));
        return newSet;
      });
      console.log('[WAITER] 🔥🔥 AUTO-DISMISSED completed/paid orders from banner:', completedOrPaidIds);
    }
  }, [orders]);
  
  // Real-time sync: Poll API with exponential backoff on errors
  React.useEffect(() => {
    const fetchCalls = async () => {
      try {
        // Determine API URL - use localhost if testing locally, otherwise use production
        const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const apiUrl = isLocalhost 
          ? 'http://localhost:3001/api/waiter-calls'
          : 'https://elopiacoffe.onrender.com/api/waiter-calls';
        
        const response = await fetch(apiUrl);
        
        if (response.status === 429) {
          // Rate limited - exponentially back off
          const newInterval = Math.min(pollingInterval * 2, 30000);
          setPollingInterval(newInterval);
          console.warn('[WAITER] ⚠️ Rate limited! Backing off to', newInterval, 'ms. Close extra tabs if you have multiple WaiterPage windows open.');
          return;
        }
        
        if (response.ok) {
          // Success - reset to normal interval
          if (pollingInterval !== 5000) {
            setPollingInterval(5000);
            console.log('[WAITER] ✅ Polling restored to normal (5s)');
          }
          
          const data = await response.json();
          const calls = data.data || data;
          if (Array.isArray(calls)) {
            // Map MongoDB _id to id for consistency
            const mappedCalls = calls.map((call: any) => ({
              ...call,
              id: call._id || call.id, // Use MongoDB _id or fallback to id
            }));
            setWaiterCalls(mappedCalls);
            setForceUpdate(prev => prev + 1);
          }
        }
      } catch (err) {
        console.error('Error fetching calls:', err);
        // Network error - back off slightly
        setPollingInterval(prev => Math.min(prev * 1.5, 15000)); // Max 15 seconds on network errors
      }
    };

    fetchCalls();
    
    const interval = setInterval(() => {
      fetchCalls();
    }, pollingInterval);
    
    return () => clearInterval(interval);
  }, [pollingInterval]);

  // 🔔 Poll for ready order notifications from MongoDB API
  React.useEffect(() => {
    const fetchReadyNotifications = async () => {
      try {
        // Determine API URL
        const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const apiUrl = isLocalhost 
          ? 'http://localhost:3001/api/waiter-notifications'
          : 'https://elopiacoffe.onrender.com/api/waiter-notifications';
        
        // Fetch ALL pending notifications (we'll filter by table assignment below)
        const response = await fetch(`${apiUrl}?status=pending`);
        
        if (response.ok) {
          const data = await response.json();
          let allNotifications = (data.data || []).map((n: any) => ({
            ...n,
            id: n._id || n.id  // Normalize MongoDB _id to id
          }));
          
          console.log('[WAITER] 🔔🔔🔔 RAW NOTIFICATIONS FROM API:', allNotifications.length);
          console.log('   - Current waiterId:', waiterId);
          console.log('   - All notifications:', JSON.stringify(allNotifications, null, 2));
          
          // Filter to show notifications for THIS waiter
          // Show if: (1) direct waiterId match OR (2) order was created by this waiter
          const myNotifications = allNotifications.filter((n: any) => {
            console.log('[WAITER] 🔍 Checking notification:', n.orderNumber);
            console.log('   - notification.waiterId:', n.waiterId);
            console.log('   - current waiterId:', waiterId);
            console.log('   - Match?', n.waiterId === waiterId);
            
            // Direct assignment: notification.waiterId matches current waiter
            if (n.waiterId === waiterId) {
              console.log('[WAITER] ✅ Notification matched by waiterId:', n.orderNumber);
              return true;
            }
            
            // 🔥 NEW: Show notifications for orders THIS WAITER CREATED
            // Check the order's createdBy field from orders list
            const order = orders.find((o: any) => (o.id || o._id) === n.orderId);
            console.log('   - Found order in orders array?', !!order);
            if (order) {
              console.log('   - order.createdBy:', order.createdBy);
              console.log('   - Match?', order.createdBy === waiterId);
            }
            
            if (order && order.createdBy === waiterId) {
              console.log('[WAITER] ✅ Notification matched by order createdBy:', n.orderNumber, order.createdBy);
              return true;
            }
            
            // Migrated orders: waiterId='migration', filter by table assignment
            if (n.waiterId === 'migration') {
              // Check if this waiter is assigned to the notification's table
              const tableNumber = n.tableNumber;
              if (tableNumber) {
                // Get table data to find tableId
                try {
                  const tablesData = localStorage.getItem('restaurant-tables');
                  const tables = tablesData ? JSON.parse(tablesData) : [];
                  // CRITICAL FIX: Ensure tables is an array before calling .find()
                  if (Array.isArray(tables)) {
                    const table = tables.find((t: any) => 
                      String(t.number) === String(tableNumber) || 
                      t.number === tableNumber
                    );
                    
                    if (table && assignedTableIds.includes(table.id)) {
                      console.log('[WAITER] ✅ Notification matched by table assignment:', n.orderNumber);
                      return true;
                    }
                  }
                } catch (e) {
                  // Silent fail - localStorage parsing error
                }
              }
            }
            
            return false;
          });
          
          console.log('[WAITER] 🔔🔔🔔 FILTERED NOTIFICATIONS:', myNotifications.length);
          console.log('   - My notifications:', JSON.stringify(myNotifications, null, 2));
          
          setReadyNotifications(myNotifications);
          console.log('[WAITER] 🔔 Loaded', myNotifications.length, 'ready notifications from MongoDB for waiter:', waiterId);
        } else {
          console.error('[WAITER] ❌ API error:', response.status);
          // Fallback to localStorage if API fails
          const notificationsData = localStorage.getItem('waiter-ready-notifications');
          const allNotifications = notificationsData ? JSON.parse(notificationsData) : [];
          const myNotifications = allNotifications
            .filter((n: any) => n.status === 'pending' && n.waiterId === waiterId)
            .map((n: any) => ({ ...n, id: n._id || n.id })); // Normalize IDs
          setReadyNotifications(myNotifications);
          console.log('[WAITER] 🔔 Loaded', myNotifications.length, 'ready notifications from localStorage (fallback) for waiter:', waiterId);
        }
      } catch (error) {
        console.error('[WAITER] ❌ Error loading notifications:', error);
        // Fallback to localStorage on error
        try {
          const notificationsData = localStorage.getItem('waiter-ready-notifications');
          const allNotifications = notificationsData ? JSON.parse(notificationsData) : [];
          const myNotifications = allNotifications
            .filter((n: any) => n.status === 'pending' && n.waiterId === waiterId)
            .map((n: any) => ({ ...n, id: n._id || n.id })); // Normalize IDs
          setReadyNotifications(myNotifications);
          console.log('[WAITER] 🔔 Loaded', myNotifications.length, 'ready notifications from localStorage (error fallback) for waiter:', waiterId);
        } catch (fallbackError) {
          console.error('[WAITER] ❌ Fallback error:', fallbackError);
        }
      }
    };

    // 🔒 CRITICAL: Don't poll if waiterId is empty (user not loaded yet)
    if (!waiterId) {
      console.log('[WAITER] ⏸️ Skipping notification polling - waiterId not loaded yet');
      return;
    }

    // Fetch immediately
    fetchReadyNotifications();
    
    // 🚀 OPTIMIZED: Check every 3 seconds (balanced for responsiveness)
    const interval = setInterval(fetchReadyNotifications, 3000);
    
    return () => clearInterval(interval);
  }, [waiterId, orders]);
  
  // Get waiter table assignments from MongoDB API
  const [waiterTableAssignments, setWaiterTableAssignments] = React.useState<Record<string, string[]>>({});
  
  // Fetch waiter assignments from MongoDB
  React.useEffect(() => {
    const fetchAssignments = async () => {
      try {
        const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const apiUrl = isLocalhost 
          ? 'http://localhost:3001/api/waiter-assignments'
          : 'https://elopiacoffe.onrender.com/api/waiter-assignments';
        
        const response = await fetch(apiUrl);
        if (response.ok) {
          const data = await response.json();
          const assignments = data.data || data;
          
          if (Array.isArray(assignments)) {
            // Convert array of assignments to Record<waiterId, tableIds[]>
            const assignmentMap: Record<string, string[]> = {};
            assignments.forEach((assignment: any) => {
              if (assignment.status === 'active' && assignment.waiterId) {
                assignmentMap[assignment.waiterId] = assignment.tableIds || [];
              }
            });
            
            console.log('[WAITER] 📥 Loaded assignments from MongoDB:', assignmentMap);
            setWaiterTableAssignments(assignmentMap);
          }
        } else {
          console.warn('[WAITER] ⚠️ Failed to fetch assignments from API, using localStorage fallback');
          // Fallback to localStorage
          const saved = localStorage.getItem('restaurant-waiter-assignments');
          if (saved) {
            setWaiterTableAssignments(JSON.parse(saved));
          }
        }
      } catch (err) {
        console.error('[WAITER] ❌ Error fetching assignments:', err);
        // Fallback to localStorage
        try {
          const saved = localStorage.getItem('restaurant-waiter-assignments');
          if (saved) {
            setWaiterTableAssignments(JSON.parse(saved));
          }
        } catch {}
      }
    };
    
    fetchAssignments();
    // Refresh assignments every 30 seconds
    const interval = setInterval(fetchAssignments, 30000);
    return () => clearInterval(interval);
  }, []);
  
  // CREATE NOTIFICATIONS FROM LOCALSTORAGE OVERRIDES (for ready orders that exist only locally)
  React.useEffect(() => {
    const createNotificationsFromOverrides = async () => {
      try {
        // Get localStorage overrides
        const overrides = localStorage.getItem('order-status-overrides');
        if (!overrides) return;
        
        const overrideMap = JSON.parse(overrides);
        const readyOrderIds = Object.keys(overrideMap).filter(id => overrideMap[id] === 'ready');
        
        if (readyOrderIds.length === 0) return;
        
        console.log('[WAITER] 🔍 Found', readyOrderIds.length, 'ready orders in overrides, checking for notifications...');
        
        // Get all orders to find details
        const allOrders = orders;
        
        for (const orderId of readyOrderIds) {
          // Find the order
          const order = allOrders.find((o: any) => 
            o.id === orderId || o._id === orderId || String(o.id) === String(orderId)
          );
          
          if (!order) continue;
          
          // Check if notification already exists in MongoDB
          const apiUrl = window.location.hostname === 'localhost' 
            ? 'http://localhost:3001/api/waiter-notifications'
            : 'https://elopiacoffe.onrender.com/api/waiter-notifications';
          
          const checkResponse = await fetch(`${apiUrl}?orderId=${orderId}`);
          if (checkResponse.ok) {
            const checkData = await checkResponse.json();
            if (checkData.data && checkData.data.length > 0) {
              continue; // Notification already exists
            }
          }
          
          // Find table assignment
          const tableNumber = order.tableNumber;
          let resolvedTableId = null;
          let assignedWaiterId = null;
          
          // AGGRESSIVE FIX: If table is Unknown, assign to current waiter by default
          if (tableNumber && tableNumber !== 'Unknown') {
            try {
              const tablesData = localStorage.getItem('restaurant-tables');
              const tables = tablesData ? JSON.parse(tablesData) : [];
              // CRITICAL FIX: Ensure tables is an array before calling .find()
              if (Array.isArray(tables)) {
                const table = tables.find((t: any) => 
                  String(t.number) === String(tableNumber) || t.number === tableNumber
                );
                
                if (table) {
                  resolvedTableId = table.id;
                  // Find waiter
                  const assignments = waiterTableAssignments;
                  for (const [wId, tableIds] of Object.entries(assignments)) {
                    if ((tableIds as string[]).includes(table.id)) {
                      assignedWaiterId = wId;
                      break;
                    }
                  }
                }
              }
            } catch (e) {
              // Silent fail - localStorage parsing error
            }
          }
          
          // AGGRESSIVE: If no waiter assigned (Unknown table), assign to current logged-in waiter
          if (!assignedWaiterId) {
            assignedWaiterId = waiterId;
            resolvedTableId = 'table-unknown';
            console.log('[WAITER] ⚠️ Table Unknown - assigning notification to current waiter:', waiterId);
          }
          
          // Create notification (now ALWAYS has a waiterId)
          if (assignedWaiterId) {
            const notification = {
              orderId: orderId,
              orderNumber: order.orderNumber,
              tableNumber: tableNumber === 'Unknown' ? 0 : tableNumber,
              tableId: resolvedTableId || `table-${tableNumber}`,
              items: order.items.map((i: any) => i.name).join(', '),
              itemCount: order.items.length,
              status: 'pending',
              waiterId: assignedWaiterId,
              type: 'order-ready'
            };
            
            try {
              const response = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(notification)
              });
              
              if (response.ok) {
                console.log('[WAITER] ✅ Created notification from override for order:', orderId);
              }
            } catch (error) {
              console.error('[WAITER] ❌ Failed to create notification:', error);
            }
          }
        }
      } catch (error) {
        console.error('[WAITER] ❌ Error creating notifications from overrides:', error);
      }
    };
    
    // Run once on mount
    if (orders.length > 0 && waiterId) {
      createNotificationsFromOverrides();
    }
  }, [orders, waiterId, waiterTableAssignments]);

  // Force update when orders array changes
  React.useEffect(() => {
    setForceUpdate(prev => prev + 1);
  }, [orders, orders.length]);
  
  const assignedTableIds = waiterTableAssignments[waiterId] || [];
  
  // Debug logging
  console.log('[WAITER] 📋 All assignments:', waiterTableAssignments);
  console.log('[WAITER] 👤 Current waiter ID:', waiterId);
  console.log('[WAITER] 🎯 My assigned table IDs:', assignedTableIds);
  console.log('[WAITER] 📞 All waiter calls:', waiterCalls);
  
  // Filter calls for this waiter only
  // Show calls that are either:
  // 1. Unassigned (assignedWaiterId is null/undefined) AND for my assigned tables
  // 2. Explicitly assigned to me (assignedWaiterId matches my waiterId)
  const filteredWaiterCalls = waiterCalls.filter((call) => {
    const isPending = call.status === 'pending';
    const isMyTable = assignedTableIds.includes(call.tableId);
    const isUnassignedCall = !call.assignedWaiterId; // No waiter assigned to this call
    const isAssignedToMe = call.assignedWaiterId === waiterId; // Call assigned to me
    
    // CRITICAL FIX: If this waiter has NO table assignments, show ALL unassigned calls
    // This allows the system to work even when admin hasn't assigned tables yet
    const noTableAssignments = assignedTableIds.length === 0;
    const shouldShow = isPending && (
      (isMyTable && (isUnassignedCall || isAssignedToMe)) || // Normal case: my tables
      (noTableAssignments && isUnassignedCall) // Fallback: show unassigned calls when waiter has no assignments
    );
    
    if (waiterCalls.length > 0) {
      console.log('[WAITER] 🔍 Filtering call:', { 
        callId: call.id, 
        tableId: call.tableId, 
        assignedWaiterId: call.assignedWaiterId,
        myWaiterId: waiterId,
        isMyTable, 
        isPending,
        isUnassignedCall,
        isAssignedToMe,
        noTableAssignments,
        shouldShow
      });
    }
    return shouldShow;
  });
  
  // ULTRA AGGRESSIVE FIX: Filter ready orders - EXPLICITLY EXCLUDE PAID ORDERS
  // Filter out ANY order with 'paid' status - these should NEVER appear
  // 🔥 AGGRESSIVE FIX: Only show 'ready' orders in banner, NOT completed ones!
  // When kitchen clicks Complete, order goes to 'completed' and should DISAPPEAR from waiter banner
  const allReadyOrders = orders.filter((o) => {
    const isPaid = o.status === 'paid';
    const isCompleted = o.status === 'completed';
    const isReady = o.status === 'ready';
    
    // AGGRESSIVE LOGGING
    if (isPaid) {
      console.log('🚫 [WAITER] BLOCKING PAID ORDER from banner:', {
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        table: o.tableNumber
      });
    }
    
    if (isCompleted) {
      console.log('✅ [WAITER] BLOCKING COMPLETED ORDER from banner (kitchen finished it):', {
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status
      });
    }
    
    // 🔥🔥🔥 ONLY show 'ready' status - NEVER show 'completed' or 'paid'
    return isReady && !isPaid && !isCompleted;
  });
  
  // CRITICAL FIX: Show only ready/completed orders created by current waiter (EXCLUDE PAID)
  // Use createdBy field to filter (most accurate)
  const myReadyOrders = allReadyOrders.filter(o => {
    const isMyOrder = o.createdBy === waiterId;
    return isMyOrder;
  });
  
  console.log('[WAITER] 📊 Ready orders (ULTRA AGGRESSIVE PAID EXCLUSION):', {
    totalOrdersInSystem: orders.length,
    paidOrdersInSystem: orders.filter(o => o.status === 'paid').length,
    readyOrCompleted: allReadyOrders.length,
    shownToMe: myReadyOrders.length,
    myWaiterId: waiterId,
    visibleOrders: myReadyOrders.map(o => ({ 
      id: o.id, 
      orderNumber: o.orderNumber,
      table: o.tableNumber, 
      status: o.status, 
      createdBy: o.createdBy 
    }))
  });
  
  // Clean up dismissed IDs ONLY when orders are truly gone
  React.useEffect(() => {
    // Skip cleanup if we don't have any orders loaded yet
    if (orders.length === 0) return;
    
    const dismissedArray = Array.from(dismissedReadyOrderIds);
    const staleIds = dismissedArray.filter(id => {
      const order = orders.find(o => o.id === id);
      return !order;
    });
    
    if (staleIds.length > 0) {
      setDismissedReadyOrderIds(prev => {
        const newSet = new Set(prev);
        staleIds.forEach(id => newSet.delete(id));
        return newSet;
      });
    }
  }, [orders.length]);
  
  // Filter out dismissed orders
  const visibleReadyOrders = myReadyOrders.filter(o => {
    const isDismissed = dismissedReadyOrderIds.has(o.id);
    if (isDismissed) {
      console.log('⚠️ [WAITER] Order dismissed from banner:', {
        orderNumber: o.orderNumber,
        orderId: o.id,
        status: o.status
      });
    }
    return !isDismissed;
  });
  
  console.log('🔥🔥🔥 [WAITER] VISIBLE READY ORDERS:', {
    myReadyOrdersCount: myReadyOrders.length,
    myReadyOrders: myReadyOrders.map(o => o.orderNumber),
    dismissedCount: dismissedReadyOrderIds.size,
    dismissedIds: Array.from(dismissedReadyOrderIds),
    visibleCount: visibleReadyOrders.length,
    visibleOrders: visibleReadyOrders.map(o => o.orderNumber)
  });

  // CRITICAL FIX: Always show banner when there are visible ready orders (cross-device sync)
  React.useEffect(() => {
    if (visibleReadyOrders.length > 0) {
      setShowReadyBanner(true);
      console.log('[WAITER] 🟢 BANNER SYNC: Showing banner for', visibleReadyOrders.length, 'ready orders');
    } else if (visibleReadyOrders.length === 0 && showReadyBanner) {
      setShowReadyBanner(false);
      console.log('[WAITER] 🔴 BANNER SYNC: Hiding banner - no ready orders');
    }
  }, [visibleReadyOrders.length, showReadyBanner]);

  // 🔥 ULTRA AGGRESSIVE: Filter stats to show ONLY this waiter's orders
  const myOrders = orders.filter(o => o.createdBy === waiterId);
  
  const pendingOrders = myOrders.filter((o) => o.status === 'pending' && o.status !== 'paid').length;
  const startedOrders = myOrders.filter((o) => o.status === 'preparing' && o.status !== 'paid').length;
  const readyOrders = visibleReadyOrders.length;
  const totalOrders = myOrders.filter((o) => o.status !== 'paid').length; // Exclude paid from total
  
  console.log('🔥 [WAITER] My orders only:', {
    waiterId,
    myOrders: myOrders.length,
    pending: pendingOrders,
    started: startedOrders,
    ready: readyOrders,
    total: totalOrders
  });
  
  // ULTRA AGGRESSIVE FIX: Create filtered orders list WITHOUT paid orders and ONLY my orders for display
  const displayOrders = myOrders.filter((o) => {
    const isPaid = o.status === 'paid';
    if (isPaid) {
      console.log('🚫 [WAITER] HIDING PAID ORDER from All Orders list:', {
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status
      });
    }
    return !isPaid; // NEVER show paid orders
  });

  // Notification system for new calls
  React.useEffect(() => {
    const currentCallCount = filteredWaiterCalls.length;
    
    // 🔥 CRITICAL FIX: Don't skip notifications on initial mount
    // Set previousCallCount on first render, but DON'T mark as initial mount yet
    if (isInitialMount.current) {
      setPreviousCallCount(currentCallCount);
      // 🔥 Set previousReadyCount to 0 initially so first ready orders trigger notification
      setPreviousReadyCount(0);
      
      // Show active call on mount if there are pending calls
      if (currentCallCount > 0 && !activeCall) {
        setActiveCall(filteredWaiterCalls[0]);
      }
      
      // 🔥 REMOVED: Don't set isInitialMount to false here
      // Let the ready orders effect handle it after checking for new orders
      return;
    }
    
    if (currentCallCount > previousCallCount) {
      const newCallsCount = currentCallCount - previousCallCount;
      const newCalls = filteredWaiterCalls.slice(-newCallsCount);
      
      newCalls.forEach(call => {
        setNotifications(prev => [{
          id: `call-${call.id}`,
          message: `New call from Table ${call.tableNumber}`,
          timestamp: new Date(),
          type: 'call'
        }, ...prev].slice(0, 20));
        
        if (!activeCall) {
          setActiveCall(call);
          
          // 🔥🔥🔥 REMOVED BEEP - VOICE ONLY!!!
          // playNotificationSound('table-call', 3000); // ❌ NO BEEP!
          // Voice notification will be handled separately
        }
      });
    }
    
    setPreviousCallCount(currentCallCount);
  }, [filteredWaiterCalls.length, forceUpdate]);

  // 🔥🔥 CRITICAL FIX: Track ready orders changes - IMMEDIATE notification without initial mount check
  React.useEffect(() => {
    const currentReadyCount = visibleReadyOrders.length;
    
    // 🔥 AGGRESSIVE FIX: Show banner and play sound IMMEDIATELY when orders become ready
    // Skip the isInitialMount check to ensure notifications work on first poll
    if (currentReadyCount > previousReadyCount && currentReadyCount > 0) {
      console.log('🔥🔥🔥 [WAITER] NEW READY ORDER DETECTED!');
      console.log('   - Previous count:', previousReadyCount);
      console.log('   - Current count:', currentReadyCount);
      console.log('   - New orders:', visibleReadyOrders.map(o => o.orderNumber));
      
      // Add notification
      setNotifications(prev => [{
        id: `ready-${Date.now()}`,
        message: `${currentReadyCount} order${currentReadyCount > 1 ? 's' : ''} ready for pickup!`,
        timestamp: new Date(),
        type: 'order-ready'
      }, ...prev].slice(0, 20));
      
      // 🔥 FORCE banner to show
      setShowReadyBanner(true);
      console.log('🔥 [WAITER] Banner shown, playing INFINITE CONTINUOUS voice...');
      
      // 🔥🔥🔥 ULTRA AGGRESSIVE CONTINUOUS VOICE (from polling) - setInterval version
      const firstOrder = visibleReadyOrders[0];
      const kitchenNumber = firstOrder.assignedKitchen === 'kitchen2' ? '2' : '1';
      const voiceMessage = `Order ready from Kitchen ${kitchenNumber}`;
      
      console.log('🔥🔥🔥 [WAITER] STARTING INFINITE CONTINUOUS VOICE (polling):', voiceMessage);
      
      // Force unlock if needed
      if (!audioUnlocked) {
        console.log('🔥 [WAITER] Audio not unlocked, forcing unlock...');
        forceUnlockAudio();
      }
      
      // 🔥🔥🔥 SPEAK FUNCTION
      const speak = () => {
        if ('speechSynthesis' in window) {
          console.log('🔥🔊 [WAITER] Playing voice NOW (polling):', voiceMessage);
          
          window.speechSynthesis.cancel(); // Clear queue first
          
          const utterance = new SpeechSynthesisUtterance(voiceMessage);
          utterance.volume = 1.0;
          utterance.rate = 0.9;
          utterance.pitch = 1.0;
          utterance.lang = 'en-US';
          
          utterance.onstart = () => console.log('🔥 [WAITER] ✅ Voice STARTED (polling)');
          utterance.onend = () => console.log('🔥 [WAITER] ✅ Voice ENDED (polling)');
          utterance.onerror = (e) => console.error('🔥 [WAITER] ❌ Voice ERROR (polling):', e);
          
          window.speechSynthesis.speak(utterance);
        }
      };
      
      // 🔥 Only start if not already playing
      if (!(window as any).readyOrderVoiceInterval) {
        // Play immediately
        speak();
        
        // 🔥🔥🔥 CONTINUOUS LOOP: setInterval plays every 5 seconds FOREVER
        const intervalId = setInterval(() => {
          console.log('🔥🔥🔥 [WAITER] INTERVAL TICK (polling) - Playing voice again...');
          speak();
        }, 5000);
        
        (window as any).readyOrderVoiceInterval = intervalId;
        console.log('✅✅✅ [WAITER] INFINITE VOICE LOOP STARTED (polling)! Interval ID:', intervalId);
      }
    }
    
    // Stop voice if no ready orders
    if (currentReadyCount === 0 && previousReadyCount > 0) {
      console.log('🔇 [WAITER] No ready orders - stopping continuous voice');
      if ((window as any).readyOrderVoiceInterval) {
        const intervalId = (window as any).readyOrderVoiceInterval;
        clearInterval(intervalId);
        (window as any).readyOrderVoiceInterval = null;
        console.log('[WAITER] ✅ Cleared interval:', intervalId);
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      stopVoiceNotification('waiter-order-ready');
    }
    
    // 🔥 CRITICAL: Mark initial mount as complete after first render
    if (isInitialMount.current) {
      isInitialMount.current = false;
      console.log('🔥 [WAITER] Initial mount complete, ready for notifications');
    }
    
    setPreviousReadyCount(currentReadyCount);
  }, [visibleReadyOrders.length, orders.length]);

  // 🔔 Alert for NEW ready notifications (audio + banner)
  React.useEffect(() => {
    if (isInitialMount.current) return;
    
    // AGGRESSIVE FIX: Show banner if there are ANY ready orders, regardless of notifications
    if (visibleReadyOrders.length > 0) {
      setShowReadyBanner(true);
      console.log('[WAITER] 🟠 AGGRESSIVE: Showing banner for', visibleReadyOrders.length, 'ready orders');
    }
    
    // Find notifications that haven't been alerted yet
    const newNotifications = readyNotifications.filter(
      n => !lastAlertedNotificationIds.current.has(n.id)
    );
    
    if (newNotifications.length > 0) {
      console.log('[WAITER] 🔔 NEW NOTIFICATIONS:', newNotifications.length);
      
      // Mark as alerted
      newNotifications.forEach(n => lastAlertedNotificationIds.current.add(n.id));
      
      // Show banner
      setShowReadyBanner(true);
      
      // Add to notification panel
      newNotifications.forEach(notif => {
        setNotifications(prev => [{
          id: notif.id,
          message: `Order #${notif.orderNumber} Ready! Table ${notif.tableNumber}`,
          timestamp: new Date(notif.createdAt),
          type: 'order-ready'
        }, ...prev].slice(0, 20));
      });
    }
  }, [readyNotifications.length]);

  // Cleanup speech on unmount
  React.useEffect(() => {
    return () => {
      if ((window as any).readyOrderSpeechInterval) {
        clearInterval((window as any).readyOrderSpeechInterval);
        (window as any).readyOrderSpeechInterval = null;
      }
      if ((window as any).readyNotificationInterval) {
        clearInterval((window as any).readyNotificationInterval);
        (window as any).readyNotificationInterval = null;
      }
      window.speechSynthesis.cancel();
    };
  }, []);

  const handleAcceptCall = async (callId: string) => {
    const call = waiterCalls.find(c => c.id === callId);
    if (!call) return;

    // Stop call notification (no sound to stop - removed beep)
    // stopNotificationSound('table-call'); // ❌ REMOVED - no beep

    try {
      // Store table number in localStorage for menu page
      // REMOVED: Data syncs via MongoDB API
      
      // Determine API URL - use localhost if testing locally, otherwise use production
      const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const callsApiUrl = isLocalhost 
        ? 'http://localhost:3001/api/waiter-calls'
        : 'https://elopiacoffe.onrender.com/api/waiter-calls';
      const tablesApiUrl = isLocalhost 
        ? 'http://localhost:3001/api/tables'
        : 'https://elopiacoffe.onrender.com/api/tables';
      
      // Update call status in API
      await fetch(`${callsApiUrl}/${callId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'accepted' }),
      });

      // Update table status in API
      await fetch(`${tablesApiUrl}/${call.tableId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'call-accepted' }),
      });

      // Clear active call modal
      setActiveCall(null);

      // Navigate to menu WITH table information
      navigate('/menu', { 
        state: { 
          tableId: call.tableId,
          tableNumber: call.tableNumber,
          callId: callId
        } 
      });
    } catch (err) {
      console.error('Error accepting call:', err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-orange-50 to-gray-100 pb-24">
      
      {/* 🔥🔥🔥 INVISIBLE AUTO-UNLOCK BUTTON - Hidden but functional */}
      {!audioUnlocked && (
        <button
          ref={unlockButtonRef}
          onClick={forceUnlockAudio}
          className="fixed top-0 left-0 w-1 h-1 opacity-0 pointer-events-auto"
          aria-label="Enable sound"
          style={{ zIndex: -1 }}
        >
          Enable Sound
        </button>
      )}
      
      <div className="max-w-7xl mx-auto px-2 py-2 lg:px-6 lg:py-4">
        {/* Incoming Call Modal */}
        {activeCall && (
          <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden transform animate-scale-in">
              {/* Header */}
              <div className="bg-gradient-to-r from-orange-600 via-orange-600 to-orange-600 px-8 py-6 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-full mb-4 shadow-lg animate-bounce">
                  <svg className="w-10 h-10 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-white mb-1">Incoming Call</h2>
                <p className="text-orange-100 text-sm">Customer needs assistance</p>
              </div>

              {/* Content */}
              <div className="px-8 py-8 text-center">
                <p className="text-gray-600 text-sm font-semibold uppercase tracking-wide mb-2">Table Number</p>
                <div className="inline-flex items-center justify-center bg-gradient-to-br from-orange-50 to-orange-50 rounded-2xl px-12 py-6 border-2 border-orange-200 mb-6">
                  <span className="text-7xl font-black bg-gradient-to-r from-orange-600 to-orange-600 bg-clip-text text-transparent">
                    {activeCall.tableNumber}
                  </span>
                </div>
                <p className="text-gray-500 text-sm mb-8">{new Date().toLocaleTimeString()}</p>

                <button
                  onClick={() => handleAcceptCall(activeCall.id)}
                  className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold text-lg py-4 rounded-xl shadow-lg hover:shadow-xl transition-all"
                >
                  Accept Call
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Ready Orders Banner - Professional Call Alert with Elegant Animation */}
        {visibleReadyOrders.length > 0 && showReadyBanner && (
          <div 
            className="fixed top-0 left-0 right-0 z-40 animate-slideDown"
            style={{
              animation: 'slideDown 0.5s ease-out forwards'
            }}
          >
            <style>{`
              @keyframes slideDown {
                from {
                  transform: translateY(-100%);
                  opacity: 0;
                }
                to {
                  transform: translateY(0);
                  opacity: 1;
                }
              }
              
              @keyframes gentleGlow {
                0%, 100% {
                  box-shadow: 0 4px 20px rgba(249, 115, 22, 0.3), 0 0 40px rgba(249, 115, 22, 0.1);
                }
                50% {
                  box-shadow: 0 4px 30px rgba(249, 115, 22, 0.5), 0 0 60px rgba(249, 115, 22, 0.2);
                }
              }
              
              @keyframes subtleFloat {
                0%, 100% {
                  transform: translateY(0px);
                }
                50% {
                  transform: translateY(-3px);
                }
              }
              
              .professional-banner {
                background: linear-gradient(135deg, #f97316 0%, #ea580c 50%, #f97316 100%);
                background-size: 200% 200%;
                animation: gentleGlow 3s ease-in-out infinite;
                border-bottom: 2px solid rgba(255, 255, 255, 0.2);
                backdrop-filter: blur(10px);
              }
              
              .icon-float {
                animation: subtleFloat 2s ease-in-out infinite;
              }
              
              .button-hover {
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
              }
              
              .button-hover:hover {
                transform: translateY(-2px);
                box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
              }
            `}</style>
            
            <div className="professional-banner text-white py-6 px-6">
              <div className="max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                  {/* Left: Icon + Message */}
                  <div className="flex items-center gap-5">
                    {/* Professional Bell Icon with Subtle Float */}
                    <div className="icon-float w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-xl">
                      <svg className="w-9 h-9 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                      </svg>
                    </div>
                    
                    {/* Message Content */}
                    <div>
                      <h3 className="text-3xl font-extrabold tracking-tight mb-1" style={{ letterSpacing: '-0.02em' }}>
                        {visibleReadyOrders.length} Order{visibleReadyOrders.length > 1 ? 's' : ''} Ready for Pickup
                      </h3>
                      <p className="text-sm font-semibold text-white/90 tracking-wide">
                        Kitchen counter — immediate service required
                      </p>
                    </div>
                  </div>

                  {/* Right: Action Buttons */}
                  <div className="flex items-center gap-4">
                    {/* Picked Up Button */}
                    <button
                      onClick={async () => {
                        try {
                          // 🔥🔥🔥 AGGRESSIVE FIX: FORCE STOP ALL AUDIO IMMEDIATELY
                          console.log('[WAITER] 🔥🔥🔥 FORCE STOPPING ALL AUDIO NOW');
                          
                          // 1. Stop voice notification system
                          stopAllVoiceNotifications();
                          
                          // 2. Cancel speech synthesis
                          if (window.speechSynthesis) {
                            window.speechSynthesis.cancel();
                            console.log('[WAITER] ✅ Speech synthesis cancelled');
                          }
                          
                          // 3. Clear voice repeat interval
                          if ((window as any).readyOrderVoiceInterval) {
                            clearInterval((window as any).readyOrderVoiceInterval);
                            (window as any).readyOrderVoiceInterval = null;
                            console.log('[WAITER] ✅ Voice repeat interval cleared');
                          }
                          
                          // 4. Clear notification interval
                          if ((window as any).readyNotificationInterval) {
                            clearInterval((window as any).readyNotificationInterval);
                            (window as any).readyNotificationInterval = null;
                            console.log('[WAITER] ✅ Notification interval cleared');
                          }
                          
                          console.log('[WAITER] ✅ ALL AUDIO FORCEFULLY STOPPED');
                          
                          // Now acknowledge notifications
                          const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
                          const apiUrl = isLocalhost 
                            ? 'http://localhost:3001/api/waiter-notifications'
                            : 'https://elopiacoffe.onrender.com/api/waiter-notifications';
                          
                          const acknowledgePromises = readyNotifications.map(async (notif) => {
                            try {
                              const response = await fetch(`${apiUrl}/${notif._id || notif.id}/acknowledge`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' }
                              });
                              if (response.ok) {
                                console.log('[WAITER] ✅ Acknowledged notification via API:', notif.id);
                              } else {
                                console.error('[WAITER] ❌ Failed to acknowledge via API:', notif.id);
                                const notificationsData = localStorage.getItem('waiter-ready-notifications');
                                const allNotifications = notificationsData ? JSON.parse(notificationsData) : [];
                                const updatedNotifications = allNotifications.map((n: any) => 
                                  n.id === notif.id ? { ...n, status: 'acknowledged' } : n
                                );
                                localStorage.setItem('waiter-ready-notifications', JSON.stringify(updatedNotifications));
                              }
                            } catch (error) {
                              console.error('[WAITER] ❌ Error acknowledging notification:', error);
                              const notificationsData = localStorage.getItem('waiter-ready-notifications');
                              const allNotifications = notificationsData ? JSON.parse(notificationsData) : [];
                              const updatedNotifications = allNotifications.map((n: any) => 
                                n.id === notif.id ? { ...n, status: 'acknowledged' } : n
                              );
                              localStorage.setItem('waiter-ready-notifications', JSON.stringify(updatedNotifications));
                            }
                          });
                          
                          await Promise.all(acknowledgePromises);
                          
                          setShowReadyBanner(false);
                          console.log('[WAITER] ✅ Acknowledged', readyNotifications.length, 'notifications');
                        } catch (error) {
                          console.error('[WAITER] ❌ Error acknowledging notifications:', error);
                        }
                      }}
                      className="button-hover bg-white text-orange-600 font-bold px-7 py-3.5 rounded-xl shadow-lg flex items-center gap-2.5 hover:bg-orange-50"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      <span>Picked Up</span>
                    </button>
                    
                    {/* Close Button */}
                    <button
                      onClick={() => {
                        // 🔥🔥🔥 AGGRESSIVE FIX: FORCE STOP ALL AUDIO IMMEDIATELY
                        console.log('[WAITER] 🔥🔥🔥 FORCE STOPPING ALL AUDIO (Close button)');
                        
                        // 1. Stop voice notification system
                        stopAllVoiceNotifications();
                        
                        // 2. Cancel speech synthesis
                        if (window.speechSynthesis) {
                          window.speechSynthesis.cancel();
                        }
                        
                        // 3. Clear voice repeat interval
                        if ((window as any).readyOrderVoiceInterval) {
                          clearInterval((window as any).readyOrderVoiceInterval);
                          (window as any).readyOrderVoiceInterval = null;
                        }
                        
                        // 4. Clear notification interval
                        if ((window as any).readyNotificationInterval) {
                          clearInterval((window as any).readyNotificationInterval);
                          (window as any).readyNotificationInterval = null;
                        }
                        
                        console.log('[WAITER] ✅ ALL AUDIO STOPPED (Close)');
                        setShowReadyBanner(false);
                      }}
                      className="button-hover bg-white/20 hover:bg-white/30 rounded-xl p-3 transition-all"
                    >
                      <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Spacer when banner is visible */}
        {visibleReadyOrders.length > 0 && showReadyBanner && (
          <div className="h-24"></div>
        )}

        {/* Notification Cards Below Banner - Professional Grid */}
        {visibleReadyOrders.length > 0 && showReadyBanner && readyNotifications.length > 0 && (
          <div className="mb-6 mt-6">
            <div className="max-w-7xl mx-auto px-4">
              {/* Notification Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {readyNotifications.map(notif => (
                  <div key={notif.id} className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border-2 border-white border-opacity-30">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="font-black text-lg">Order #{notif.orderNumber}</p>
                        <p className="text-sm font-bold opacity-95 flex items-center gap-2 mt-1">
                          {/* Professional Table Icon */}
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                          </svg>
                          <span>Table {notif.tableNumber}</span>
                        </p>
                        <p className="text-xs font-medium opacity-90 mt-2">
                          {notif.itemCount} item{notif.itemCount > 1 ? 's' : ''}: {notif.items.substring(0, 40)}
                          {notif.items.length > 40 && '...'}
                        </p>
                      </div>
                      <button
                        onClick={async () => {
                          try {
                            // Determine API URL
                            const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
                            const apiUrl = isLocalhost 
                              ? 'http://localhost:3001/api/waiter-notifications'
                              : 'https://elopiacoffe.onrender.com/api/waiter-notifications';
                            
                            // Mark this notification as acknowledged via MongoDB API
                            try {
                              const response = await fetch(`${apiUrl}/${notif._id || notif.id}/acknowledge`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' }
                              });
                              
                              if (response.ok) {
                                console.log('[WAITER] ✅ Acknowledged notification via API:', notif.id);
                              } else {
                                console.error('[WAITER] ❌ Failed to acknowledge via API:', notif.id);
                                // Fallback to localStorage
                                const notificationsData = localStorage.getItem('waiter-ready-notifications');
                                const allNotifications = notificationsData ? JSON.parse(notificationsData) : [];
                                const updatedNotifications = allNotifications.map((n: any) => 
                                  n.id === notif.id ? { ...n, status: 'acknowledged' } : n
                                );
                                localStorage.setItem('waiter-ready-notifications', JSON.stringify(updatedNotifications));
                              }
                            } catch (apiError) {
                              console.error('[WAITER] ❌ API error acknowledging notification:', apiError);
                              // Fallback to localStorage
                              const notificationsData = localStorage.getItem('waiter-ready-notifications');
                              const allNotifications = notificationsData ? JSON.parse(notificationsData) : [];
                              const updatedNotifications = allNotifications.map((n: any) => 
                                n.id === notif.id ? { ...n, status: 'acknowledged' } : n
                              );
                              localStorage.setItem('waiter-ready-notifications', JSON.stringify(updatedNotifications));
                            }
                            
                            // Check if no more notifications remain (MongoDB will show updated state on next poll)
                            // For immediate UI update, we can optimistically hide this notification
                            const remainingNotifications = readyNotifications.filter(n => n.id !== notif.id);
                            if (remainingNotifications.length === 0) {
                              // Stop sound
                              if ((window as any).readyNotificationInterval) {
                                clearInterval((window as any).readyNotificationInterval);
                                (window as any).readyNotificationInterval = null;
                              }
                              window.speechSynthesis.cancel();
                              setShowReadyBanner(false);
                            }
                          } catch (error) {
                            console.error('[WAITER] ❌ Error acknowledging notification:', error);
                          }
                        }}
                        className="bg-white text-orange-600 rounded-lg p-2 hover:bg-orange-50 transition-all flex-shrink-0"
                        title="Mark as picked up"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Header Section - Centered Layout with Logo - Professional Size */}
        <div className={`py-4 mb-4 transition-all ${readyNotifications.length > 0 && showReadyBanner ? 'mt-60' : ''} lg:py-6 lg:mb-6 border-b border-gray-200`}>
          <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100 lg:p-5 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-4 lg:gap-8">
              {/* 🏆 ELOPIA LOGO - Left - CRITICAL BRANDING */}
              <div className="flex-shrink-0">
                <ElopiaLogo size="xl" showGlow />
              </div>
              
              {/* Title - Center */}
              <div className="flex-1 text-center">
                <h1 className="text-xl font-black bg-gradient-to-r from-orange-600 via-orange-600 to-orange-600 bg-clip-text text-transparent lg:text-3xl">
                  Waiter Dashboard
                </h1>
                <p className="text-xs text-gray-600 font-medium lg:text-sm">ELOPIA Coffee - Service Management</p>
              </div>

              {/* Icon & Notifications - Right */}
              <div className="flex items-center gap-3 lg:gap-4 flex-shrink-0">
                {user && (
                  <div className="text-right">
                    <p className="text-xs text-gray-500 uppercase tracking-wider">Waiter</p>
                    <p className="text-sm font-bold text-gray-800 lg:text-base">{user.firstName} {user.lastName}</p>
                  </div>
                )}
                <button
                  onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                  className="relative p-2.5 bg-gradient-to-br from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 rounded-xl transition-all shadow-lg lg:p-3"
                >
                  <svg className="w-5 h-5 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                  </svg>
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold lg:w-6 lg:h-6 shadow-lg animate-pulse">
                      {notifications.length}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs - Professional Size */}
        <div className="flex gap-2 mb-4 bg-white rounded-xl p-2 shadow-md lg:gap-3 lg:mb-6 lg:rounded-2xl lg:p-3">
          <button
            onClick={() => setActiveTab('calls')}
            className={clsx(
              'flex-1 px-4 py-3 font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 lg:px-6 lg:py-4 lg:text-lg lg:gap-3',
              activeTab === 'calls'
                ? 'bg-gradient-to-r from-red-500 to-orange-600 text-white shadow-lg'
                : 'text-gray-600 hover:bg-gray-50'
            )}
          >
            <svg className="w-4 h-4 lg:w-5 lg:h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
            </svg>
            <span className="hidden sm:inline">Incoming Calls</span>
            <span className="sm:hidden">Calls</span>
            {filteredWaiterCalls.length > 0 && (
              <span className="ml-1 bg-white text-red-600 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold lg:ml-2 lg:w-7 lg:h-7 lg:text-sm">
                {filteredWaiterCalls.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={clsx(
              'flex-1 px-4 py-3 font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 lg:px-6 lg:py-4 lg:text-lg lg:gap-3',
              activeTab === 'orders'
                ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg'
                : 'text-gray-600 hover:bg-gray-50'
            )}
          >
            <svg className="w-4 h-4 lg:w-5 lg:h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 6H6.28l-.31-1.243A1 1 0 005 4H3z" />
            </svg>
            <span className="hidden sm:inline">Order Status</span>
            <span className="sm:hidden">Orders</span>
            {(totalOrders > 0 || readyNotifications.length > 0) && (
              <span className="ml-1 bg-white text-orange-600 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold lg:ml-2 lg:w-7 lg:h-7 lg:text-sm">
                {readyNotifications.length > 0 ? readyNotifications.length : totalOrders}
              </span>
            )}
          </button>
        </div>

        {/* 🔥 PROFESSIONAL: Quick Action - Make Order Button - Only show in Calls tab */}
        {activeTab === 'calls' && (
          <div className="mb-6">
            <button
              onClick={() => navigate('/menu')}
              className="w-full bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all transform hover:scale-[1.02] active:scale-[0.98] border-2 border-orange-500"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                      <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.001a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.001a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="text-left flex-1">
                    <h3 className="text-xl font-black text-white mb-1">Make New Order</h3>
                    <p className="text-sm text-orange-100 font-medium">Take customer orders directly</p>
                  </div>
                </div>
                <svg className="w-7 h-7 text-white flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </div>
            </button>
          </div>
        )}

        {/* Calls Section */}
        {activeTab === 'calls' && (
          <div>
            <div className="mb-4 lg:mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-1 lg:text-3xl lg:mb-2 flex items-center gap-3">
                <svg className="w-6 h-6 lg:w-8 lg:h-8 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                </svg>
                Calls
              </h2>
              <p className="text-sm text-gray-600 lg:text-base">Respond promptly</p>
            </div>

            {/* KPI Cards - Professional Size */}
            <div className="grid grid-cols-3 gap-3 mb-4 lg:gap-5 lg:mb-8">
              <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-4 border-2 border-red-200 shadow-md lg:p-6 lg:rounded-2xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-red-700 uppercase tracking-wide lg:text-sm">Incoming</p>
                    <p className="text-2xl font-black text-red-600 mt-1 lg:text-4xl lg:mt-2">{filteredWaiterCalls.length}</p>
                  </div>
                  <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg lg:w-14 lg:h-14">
                    <svg className="w-5 h-5 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-4 border-2 border-orange-200 shadow-md lg:p-6 lg:rounded-2xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-orange-700 uppercase tracking-wide lg:text-sm">Active</p>
                    <p className="text-2xl font-black text-orange-600 mt-1 lg:text-4xl lg:mt-2">0</p>
                  </div>
                  <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg lg:w-14 lg:h-14">
                    <svg className="w-5 h-5 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-4 border-2 border-orange-200 shadow-md lg:p-6 lg:rounded-2xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-orange-700 uppercase tracking-wide lg:text-sm">Total</p>
                    <p className="text-2xl font-black text-orange-600 mt-1 lg:text-4xl lg:mt-2">{filteredWaiterCalls.length}</p>
                  </div>
                  <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg lg:w-14 lg:h-14">
                    <svg className="w-5 h-5 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Calls List - Compact */}
            {filteredWaiterCalls.length > 0 ? (
              <div className="space-y-2 lg:space-y-3">
                {filteredWaiterCalls.map((call) => {
                  // Check if this is a customer order
                  const isCustomerOrder = call.status === 'order-placed' && call.orderDetails;
                  const orderDetails = call.orderDetails;
                  
                  return (
                    <div
                      key={call.id}
                      className={clsx(
                        "bg-white border rounded-lg p-2 flex items-center gap-2 shadow-sm lg:border-2 lg:rounded-xl lg:p-4 lg:gap-4",
                        isCustomerOrder 
                          ? "border-green-400 animate-pulse-slow bg-gradient-to-r from-green-50 to-orange-50" 
                          : "border-orange-300 animate-pulse-slow"
                      )}
                    >
                      <div className={clsx(
                        "flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center shadow lg:w-12 lg:h-12",
                        isCustomerOrder
                          ? "bg-gradient-to-br from-green-400 to-green-500"
                          : "bg-gradient-to-br from-orange-400 to-orange-500"
                      )}>
                        {isCustomerOrder ? (
                          <svg className="w-4 h-4 text-white lg:w-6 lg:h-6" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                            <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.001a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.001a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4 text-white lg:w-6 lg:h-6" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                          </svg>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        {isCustomerOrder ? (
                          <>
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-black text-sm text-gray-900 lg:text-xl">Table {call.tableNumber}</p>
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[8px] font-bold bg-green-100 text-green-700 lg:text-xs lg:px-3 lg:py-1">
                                📋 ORDER
                              </span>
                            </div>
                            {orderDetails && (
                              <>
                                <p className="text-[9px] text-gray-700 font-bold lg:text-sm mb-0.5">
                                  Order {orderDetails.orderNumber} • {orderDetails.totalAmount?.toFixed(0)} ብር
                                </p>
                                <p className="text-[8px] text-gray-600 font-medium lg:text-xs line-clamp-1">
                                  {orderDetails.items?.slice(0, 2).map((item: any) => `${item.quantity}x ${item.name}`).join(', ')}
                                  {orderDetails.items?.length > 2 && ` +${orderDetails.items.length - 2} more`}
                                </p>
                              </>
                            )}
                            <p className="text-[7px] text-gray-500 font-medium lg:text-[10px] mt-0.5">{call.timestamp}</p>
                          </>
                        ) : (
                          <>
                            <p className="font-black text-sm text-gray-900 lg:text-xl">Table {call.tableNumber}</p>
                            <p className="text-[8px] text-gray-600 font-medium lg:text-xs">{call.timestamp}</p>
                          </>
                        )}
                      </div>

                      <button
                        onClick={() => handleAcceptCall(call.id)}
                        className={clsx(
                          "px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all shadow-sm font-bold text-[9px] lg:px-5 lg:py-2.5 lg:gap-2 lg:text-sm lg:rounded-xl",
                          isCustomerOrder
                            ? "bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white"
                            : "bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white"
                        )}
                      >
                        <svg className="w-2.5 h-2.5 lg:w-4 lg:h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Accept
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border border-gray-200 p-6 text-center lg:rounded-xl lg:p-10">
                <div className="inline-flex items-center justify-center w-10 h-10 bg-gray-200 rounded-full mb-2 lg:w-16 lg:h-16 lg:mb-3">
                  <svg className="w-5 h-5 text-gray-400 lg:w-8 lg:h-8" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                  </svg>
                </div>
                <p className="text-sm font-bold text-gray-600 lg:text-base">No calls</p>
                <p className="text-[9px] text-gray-500 mt-0.5 lg:text-xs lg:mt-1">All caught up!</p>
              </div>
            )}
          </div>
        )}

        {/* Orders Section */}
        {activeTab === 'orders' && (
          <div>
            <div className="mb-4 lg:mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-1 lg:text-3xl lg:mb-2 flex items-center gap-3">
                <svg className="w-6 h-6 lg:w-8 lg:h-8 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                  <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                </svg>
                Orders
              </h2>
              <p className="text-sm text-gray-600 lg:text-base">Kitchen to table</p>
            </div>

            {/* Stats - Minimized Orange Compact Design */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              {/* PENDING Card - Orange Minimized */}
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-2 border border-orange-200 shadow-sm">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[9px] font-bold text-orange-700 uppercase tracking-wide">Pending</p>
                  <div className="w-6 h-6 bg-orange-600 rounded-lg flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
                <p className="text-xl font-black text-orange-600">{pendingOrders}</p>
              </div>

              {/* PREPARING Card - Orange Minimized */}
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-2 border border-orange-200 shadow-sm">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[9px] font-bold text-orange-700 uppercase tracking-wide">Preparing</p>
                  <div className="w-6 h-6 bg-orange-600 rounded-lg flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 4H6.28l-.31-1.243A1 1 0 005 2H3a1 1 0 100 2z" />
                    </svg>
                  </div>
                </div>
                <p className="text-xl font-black text-orange-600">{startedOrders}</p>
              </div>

              {/* READY Card - Orange Minimized */}
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-2 border border-orange-200 shadow-sm relative">
                {readyOrders > 0 && (
                  <div className="absolute top-1 right-1 w-2 h-2 bg-orange-500 rounded-full animate-ping"></div>
                )}
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[9px] font-bold text-orange-700 uppercase tracking-wide">Ready</p>
                  <div className="w-6 h-6 bg-orange-600 rounded-lg flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
                <p className="text-xl font-black text-orange-600">{readyOrders}</p>
              </div>

              {/* TOTAL Card - Orange Minimized */}
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-2 border border-orange-200 shadow-sm">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[9px] font-bold text-orange-700 uppercase tracking-wide">Total</p>
                  <div className="w-6 h-6 bg-orange-600 rounded-lg flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                    </svg>
                  </div>
                </div>
                <p className="text-xl font-black text-orange-600">{totalOrders}</p>
              </div>
            </div>

            {/* Orders List - Professional Design */}
            {displayOrders.length > 0 ? (
              <div className="bg-white rounded-xl border-2 border-gray-200 shadow-lg overflow-hidden lg:rounded-2xl">
                <div className="bg-gradient-to-r from-gray-100 to-gray-200 px-4 py-3 border-b-2 border-gray-300 lg:px-6 lg:py-4">
                  <h3 className="text-sm font-bold text-gray-900 lg:text-lg">All Orders (Excluding Paid)</h3>
                </div>
                <div className="divide-y-2 divide-gray-100">
                  {displayOrders.map((order, idx) => (
                    <div
                      key={order.id}
                      className="p-4 hover:bg-orange-50 transition-all cursor-pointer lg:p-5 hover:shadow-inner"
                    >
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 lg:gap-3 lg:mb-2">
                            <span className="font-black text-sm text-gray-900 lg:text-lg">#{order.orderNumber}</span>
                            <span className="text-xs font-bold text-gray-700 bg-gray-200 px-2.5 py-1 rounded-lg lg:text-sm lg:px-3 lg:py-1.5 shadow-sm">
                              Table {order.tableNumber}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 font-medium mb-1 lg:text-base">
                            {order.items.slice(0, 2).map((item) => item.name).join(', ')}
                            {order.items.length > 2 && <span className="text-orange-600 font-bold"> +{order.items.length - 2} more</span>}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <svg className="w-3.5 h-3.5 text-gray-500 lg:w-4 lg:h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                            </svg>
                            <p className="text-xs text-gray-600 font-medium lg:text-sm">
                              {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <span
                            className={clsx(
                              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shadow-md lg:px-4 lg:py-2 lg:text-sm',
                              order.status === 'pending' ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white' :
                              order.status === 'preparing' ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white' :
                              order.status === 'ready' ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white animate-pulse' :
                              'bg-gradient-to-r from-gray-500 to-gray-600 text-white'
                            )}
                          >
                            {order.status === 'pending' && (
                              <svg className="w-3.5 h-3.5 lg:w-4 lg:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            )}
                            {order.status === 'preparing' && (
                              <svg className="w-3.5 h-3.5 lg:w-4 lg:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                              </svg>
                            )}
                            {order.status === 'ready' && (
                              <svg className="w-3.5 h-3.5 lg:w-4 lg:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            )}
                            <span>
                              {order.status === 'pending' ? 'Pending' :
                               order.status === 'preparing' ? 'Preparing' :
                               order.status === 'ready' ? 'Ready' : order.status}
                            </span>
                          </span>
                          <p className="text-lg font-black text-gray-900 mt-2 lg:text-xl lg:mt-3">{order.totalAmount.toFixed(0)} ብር</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border-2 border-dashed border-gray-300 p-12 text-center shadow-inner lg:p-16">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-200 rounded-full mb-4 shadow-md lg:w-20 lg:h-20 lg:mb-5">
                  <svg className="w-8 h-8 text-gray-400 lg:w-10 lg:h-10" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 6H6.28l-.31-1.243A1 1 0 005 4H3z" />
                  </svg>
                </div>
                <p className="text-lg font-bold text-gray-600 mb-1 lg:text-xl">No orders yet</p>
                <p className="text-sm text-gray-500 lg:text-base">Orders will appear here</p>
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes scale-in {
          from {
            transform: scale(0.9);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
        .animate-scale-in {
          animation: scale-in 0.3s ease-out;
        }
        @keyframes pulse-slow {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.95;
          }
        }
        .animate-pulse-slow {
          animation: pulse-slow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        @keyframes pulse-opaque {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.02);
          }
        }
        .animate-pulse-opaque {
          animation: pulse-opaque 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
};

export default WaiterPage;
