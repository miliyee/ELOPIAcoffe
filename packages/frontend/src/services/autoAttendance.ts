/**
 * Automatic Attendance Recording Service
 * NOW USES POSTGRESQL API INSTEAD OF LOCALSTORAGE
 */

const API_BASE = window.location.hostname === 'localhost' 
  ? 'http://localhost:3001/api'
  : 'https://elopiacoffe.onrender.com/api';

interface AttendanceRecord {
  id: string;
  userId: string; // Maps to employeeId from backend
  checkIn: Date;
  checkOut: Date | null;
  status: 'present' | 'late' | 'absent';
  workHours: number;
  overtimeHours: number;
  notes: string;
}

/**
 * Get work schedule settings from API
 */
const getWorkSchedule = async () => {
  try {
    const response = await fetch(`${API_BASE}/settings?category=attendance`);
    const data = await response.json();
    
    if (data.success && data.data.length > 0) {
      const settings = data.data.reduce((acc: any, setting: any) => {
        acc[setting.key] = setting.value;
        return acc;
      }, {});
      
      return {
        entranceTime: settings['attendance.entranceTime'] || '08:00',
        exitTime: settings['attendance.exitTime'] || '17:00',
        lateThreshold: parseInt(settings['attendance.lateThreshold']) || 15,
      };
    }
  } catch (error) {
    console.error('[AUTO-ATTENDANCE] Error fetching settings:', error);
  }
  
  return {
    entranceTime: '08:00',
    exitTime: '17:00',
    lateThreshold: 15,
  };
};

/**
 * Check if user already checked in today via API
 */
const hasCheckedInToday = async (userId: string): Promise<boolean> => {
  try {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const response = await fetch(`${API_BASE}/attendance?employeeId=${userId}&date=${today}`);
    const data = await response.json();
    
    if (data.success && data.data.length > 0) {
      const todayRecord = data.data.find((r: any) => r.checkIn !== null);
      return !!todayRecord;
    }
  } catch (error) {
    console.error('[AUTO-ATTENDANCE] Error checking today\'s attendance:', error);
  }
  
  return false;
};

/**
 * Calculate attendance status based on check-in time
 */
const calculateStatus = async (checkInTime: Date): Promise<'present' | 'late'> => {
  const schedule = await getWorkSchedule();
  const [entranceHour, entranceMinute] = schedule.entranceTime.split(':').map(Number);
  
  // Create entrance time for today
  const entranceDateTime = new Date(checkInTime);
  entranceDateTime.setHours(entranceHour, entranceMinute, 0, 0);
  
  // Add late threshold
  const lateThreshold = new Date(entranceDateTime);
  lateThreshold.setMinutes(lateThreshold.getMinutes() + schedule.lateThreshold);
  
  // Check if late
  if (checkInTime > lateThreshold) {
    return 'late';
  }
  
  return 'present';
};

/**
 * Record attendance on login - SAVES TO POSTGRESQL API
 */
export const recordAttendanceOnLogin = async (userId: string, username: string) => {
  // Check if already checked in today
  if (await hasCheckedInToday(userId)) {
    console.log(`[AUTO-ATTENDANCE] User ${username} already checked in today`);
    return;
  }
  
  const now = new Date();
  const today = now.toISOString().split('T')[0]; // YYYY-MM-DD
  const status = await calculateStatus(now);
  
  // Create attendance record via API
  try {
    const response = await fetch(`${API_BASE}/attendance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        employeeId: userId,
        employeeName: username,
        date: today,
        checkIn: now.toISOString(),
        checkOut: null,
        status,
        workHours: 0,
        overtimeHours: 0,
        notes: status === 'late' ? 'Auto-recorded: Late arrival' : 'Auto-recorded: On-time arrival',
      }),
    });
    
    const result = await response.json();
    
    if (result.success) {
      console.log(`[AUTO-ATTENDANCE] ✓ Recorded attendance for ${username}:`, {
        time: now.toLocaleTimeString(),
        status: status.toUpperCase(),
        checkIn: now.toISOString(),
      });
      
      // Show notification to user
      showNotification(status, now);
    } else {
      console.error('[AUTO-ATTENDANCE] Failed to record:', result);
    }
  } catch (error) {
    console.error('[AUTO-ATTENDANCE] API error:', error);
  }
};

/**
 * Show attendance notification
 */
const showNotification = (status: 'present' | 'late', time: Date) => {
  if (typeof window === 'undefined') return;
  
  const statusText = status === 'present' ? 'ON TIME' : 'LATE';
  
  // Professional SVG icons
  const successIcon = `
    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
    </svg>
  `;
  
  const warningIcon = `
    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
    </svg>
  `;
  
  const clockIcon = `
    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
    </svg>
  `;
  
  const icon = status === 'present' ? successIcon : warningIcon;
  
  // Create a temporary notification element
  const notification = document.createElement('div');
  notification.className = `fixed top-20 right-4 z-50 px-6 py-4 rounded-lg shadow-2xl border-2 ${
    status === 'present' 
      ? 'bg-orange-500 border-orange-600 text-white' 
      : 'bg-orange-500 border-orange-600 text-white'
  } animate-bounce`;
  notification.innerHTML = `
    <div class="flex items-center gap-3">
      <div class="flex-shrink-0">${icon}</div>
      <div>
        <p class="font-bold text-lg">Attendance Recorded: ${statusText}</p>
        <p class="text-sm opacity-90 flex items-center gap-1 mt-1">
          ${clockIcon}
          <span>Check-in: ${time.toLocaleTimeString()}</span>
        </p>
      </div>
    </div>
  `;
  
  document.body.appendChild(notification);
  
  // Remove after 5 seconds
  setTimeout(() => {
    notification.style.transition = 'opacity 0.5s';
    notification.style.opacity = '0';
    setTimeout(() => notification.remove(), 500);
  }, 5000);
};

/**
 * Record checkout on logout - UPDATES POSTGRESQL API
 */
export const recordCheckoutOnLogout = async (userId: string, username: string) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    
    // Find today's attendance record via API
    const response = await fetch(`${API_BASE}/attendance?employeeId=${userId}&date=${today}`);
    const data = await response.json();
    
    if (!data.success || data.data.length === 0) {
      console.log(`[AUTO-ATTENDANCE] No records found for user ${username} today`);
      return;
    }
    
    const todayRecord = data.data.find((r: any) => r.checkIn && !r.checkOut);
    
    if (!todayRecord) {
      console.log(`[AUTO-ATTENDANCE] No active check-in found for user ${username} today`);
      return;
    }
    
    // Calculate work hours
    const checkInTime = new Date(todayRecord.checkIn);
    const workHours = (now.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);
    const overtimeHours = workHours > 8 ? workHours - 8 : 0;
    
    // Update record via API
    const updateResponse = await fetch(`${API_BASE}/attendance/${todayRecord.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        checkOut: now.toISOString(),
        workHours: parseFloat(workHours.toFixed(2)),
        overtimeHours: parseFloat(overtimeHours.toFixed(2)),
      }),
    });
    
    const updateResult = await updateResponse.json();
    
    if (updateResult.success) {
      console.log(`[AUTO-ATTENDANCE] ✓ Recorded checkout for ${username}:`, {
        time: now.toLocaleTimeString(),
        workHours: workHours.toFixed(2),
        overtime: overtimeHours.toFixed(2),
      });
    }
  } catch (error) {
    console.error('[AUTO-ATTENDANCE] Error recording checkout:', error);
  }
};

/**
 * Get all attendance records from API - GROUPED BY USER
 */
export const getAllAttendanceRecords = async (): Promise<Record<string, AttendanceRecord[]>> => {
  try {
    const response = await fetch(`${API_BASE}/attendance`);
    const data = await response.json();
    
    if (data.success) {
      // Group records by employeeId (map to userId for compatibility)
      const grouped: Record<string, AttendanceRecord[]> = {};
      
      data.data.forEach((record: any) => {
        const userId = record.employeeId;
        if (!grouped[userId]) {
          grouped[userId] = [];
        }
        
        grouped[userId].push({
          id: record.id || record._id,
          userId: record.employeeId,
          checkIn: new Date(record.checkIn),
          checkOut: record.checkOut ? new Date(record.checkOut) : null,
          status: record.status,
          workHours: parseFloat(record.workHours) || 0,
          overtimeHours: parseFloat(record.overtimeHours) || 0,
          notes: record.notes || '',
        });
      });
      
      console.log('[AUTO-ATTENDANCE] ✓ Loaded records from API:', Object.keys(grouped).length, 'users');
      return grouped;
    }
  } catch (error) {
    console.error('[AUTO-ATTENDANCE] Error fetching records:', error);
  }
  
  return {};
};

/**
 * Get attendance records for a specific user from API
 */
export const getUserAttendanceRecords = async (userId: string): Promise<AttendanceRecord[]> => {
  try {
    const response = await fetch(`${API_BASE}/attendance?employeeId=${userId}`);
    const data = await response.json();
    
    if (data.success) {
      return data.data.map((record: any) => ({
        id: record.id || record._id,
        userId: record.employeeId,
        checkIn: new Date(record.checkIn),
        checkOut: record.checkOut ? new Date(record.checkOut) : null,
        status: record.status,
        workHours: parseFloat(record.workHours) || 0,
        overtimeHours: parseFloat(record.overtimeHours) || 0,
        notes: record.notes || '',
      }));
    }
  } catch (error) {
    console.error('[AUTO-ATTENDANCE] Error fetching user records:', error);
  }
  
  return [];
};

/**
 * Clear all attendance records via API (admin only)
 */
export const clearAllAttendanceRecords = async () => {
  console.log('[AUTO-ATTENDANCE] Clear all via API - not implemented (use database admin tools)');
};
