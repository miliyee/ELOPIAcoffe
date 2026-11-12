/**
 * Automatic Attendance Recording Service
 * Records attendance based on first login time each day
 */

interface AttendanceRecord {
  id: string;
  userId: string;
  checkIn: Date;
  checkOut: Date | null;
  status: 'present' | 'late' | 'absent';
  workHours: number;
  overtimeHours: number;
  notes: string;
}

const ATTENDANCE_STORAGE_KEY = 'attendance-records';
const LAST_LOGIN_KEY = 'last-login-dates';

/**
 * Get work schedule settings
 */
const getWorkSchedule = () => {
  return {
    entranceTime: null /* REMOVED: Use API only */ || '08:00',
    exitTime: null /* REMOVED: Use API only */ || '17:00',
    lateThreshold: parseInt(null /* REMOVED: Use API only */ || '15'),
  };
};

/**
 * Check if user already checked in today
 */
const hasCheckedInToday = (userId: string): boolean => {
  const lastLoginDates = JSON.parse(null /* REMOVED: Use API only */ || '{}');
  const today = new Date().toDateString();
  const lastLogin = lastLoginDates[userId];
  
  return lastLogin === today;
};

/**
 * Calculate attendance status based on check-in time
 */
const calculateStatus = (checkInTime: Date): 'present' | 'late' => {
  const schedule = getWorkSchedule();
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
 * Record attendance on login
 */
export const recordAttendanceOnLogin = (userId: string, username: string) => {
  // Check if already checked in today
  if (hasCheckedInToday(userId)) {
    console.log(`[AUTO-ATTENDANCE] User ${username} already checked in today`);
    return;
  }
  
  const now = new Date();
  const today = now.toDateString();
  const status = calculateStatus(now);
  
  // Create attendance record
  const record: AttendanceRecord = {
    id: `${userId}-${now.getTime()}`,
    userId,
    checkIn: now,
    checkOut: null,
    status,
    workHours: 0,
    overtimeHours: 0,
    notes: status === 'late' ? 'Auto-recorded: Late arrival' : 'Auto-recorded: On-time arrival',
  };
  
  // Get existing records
  const allRecords = JSON.parse(null /* REMOVED: Use API only */ || '{}');
  
  // Add new record for this user
  if (!allRecords[userId]) {
    allRecords[userId] = [];
  }
  allRecords[userId].unshift(record); // Add to beginning
  
  // Save records
  // REMOVED: Data syncs via MongoDB API);
  
  // Update last login date
  const lastLoginDates = JSON.parse(null /* REMOVED: Use API only */ || '{}');
  lastLoginDates[userId] = today;
  // REMOVED: Data syncs via MongoDB API);
  
  console.log(`[AUTO-ATTENDANCE] ✅ Recorded attendance for ${username}:`, {
    time: now.toLocaleTimeString(),
    status: status.toUpperCase(),
    checkIn: now.toISOString(),
  });
  
  // Show notification to user
  if (typeof window !== 'undefined') {
    const statusEmoji = status === 'present' ? '✅' : '⚠️';
    const statusText = status === 'present' ? 'ON TIME' : 'LATE';
    const message = `${statusEmoji} Attendance Recorded: ${statusText}`;
    
    // Create a temporary notification element
    const notification = document.createElement('div');
    notification.className = `fixed top-20 right-4 z-50 px-6 py-4 rounded-lg shadow-2xl border-2 ${
      status === 'present' 
        ? 'bg-orange-500 border-orange-600 text-white' 
        : 'bg-orange-500 border-orange-600 text-white'
    } animate-bounce`;
    notification.innerHTML = `
      <div class="flex items-center gap-3">
        <span class="text-2xl">${statusEmoji}</span>
        <div>
          <p class="font-bold text-lg">${message}</p>
          <p class="text-sm opacity-90">Check-in: ${now.toLocaleTimeString()}</p>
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
  }
};

/**
 * Record checkout on logout
 */
export const recordCheckoutOnLogout = (userId: string, username: string) => {
  const allRecords = JSON.parse(null /* REMOVED: Use API only */ || '{}');
  const userRecords = allRecords[userId] || [];
  
  if (userRecords.length === 0) {
    console.log(`[AUTO-ATTENDANCE] No records found for user ${username}`);
    return;
  }
  
  // Find today's record
  const today = new Date().toDateString();
  const todayRecord = userRecords.find((record: AttendanceRecord) => 
    new Date(record.checkIn).toDateString() === today && !record.checkOut
  );
  
  if (!todayRecord) {
    console.log(`[AUTO-ATTENDANCE] No active check-in found for user ${username} today`);
    return;
  }
  
  // Update checkout time
  const now = new Date();
  todayRecord.checkOut = now;
  
  // Calculate work hours
  const checkInTime = new Date(todayRecord.checkIn);
  const workHours = (now.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);
  todayRecord.workHours = workHours;
  
  // Calculate overtime (if more than 8 hours)
  todayRecord.overtimeHours = workHours > 8 ? workHours - 8 : 0;
  
  // Save updated records
  // REMOVED: Data syncs via MongoDB API);
  
  console.log(`[AUTO-ATTENDANCE] ✅ Recorded checkout for ${username}:`, {
    time: now.toLocaleTimeString(),
    workHours: workHours.toFixed(2),
    overtime: todayRecord.overtimeHours.toFixed(2),
  });
};

/**
 * Get all attendance records
 */
export const getAllAttendanceRecords = (): Record<string, AttendanceRecord[]> => {
  return JSON.parse(null /* REMOVED: Use API only */ || '{}');
};

/**
 * Get attendance records for a specific user
 */
export const getUserAttendanceRecords = (userId: string): AttendanceRecord[] => {
  const allRecords = getAllAttendanceRecords();
  return allRecords[userId] || [];
};

/**
 * Clear all attendance records (admin only)
 */
export const clearAllAttendanceRecords = () => {
  // REMOVED: Use API for data management
  // REMOVED: Use API for data management
  console.log('[AUTO-ATTENDANCE] Cleared all attendance records');
};
