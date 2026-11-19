/**
 * Attendance Service - Auto-tracks entrance/exit times
 * Uses Ethiopian time and work schedule settings
 */

const API_BASE = window.location.hostname === 'localhost' 
  ? 'http://localhost:3001/api'
  : 'https://elopiacoffe.onrender.com/api';

interface WorkSchedule {
  entranceTime: string; // HH:MM format (Ethiopian time)
  exitTime: string;     // HH:MM format (Ethiopian time)
  lateThreshold: number; // minutes
}

interface AttendanceRecord {
  _id?: string;
  id?: string;
  employeeId: string;
  employeeName: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: 'present' | 'late' | 'absent';
  workHours: number;
  overtimeHours: number;
  notes: string;
}

/**
 * Get Ethiopian time from dashboard time
 * Ethiopian time is 6 hours behind UTC in most cases
 */
const getEthiopianTime = (): Date => {
  return new Date(); // Server time is already Ethiopian
};

/**
 * Format time in Ethiopian format (HH:MM:SS with አፍታ/ማታ indicator)
 */
const formatEthiopianTime = (date: Date): string => {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  
  // Ethiopian time notation: ከሰዓት 12:00 ቀን starts at 6:00 AM UTC
  // Morning (አፍታ): 12:00 AM - 11:59 AM UTC = 6:00 አፍታ - 5:59 ማታ Ethiopian
  // Evening (ማታ): 12:00 PM - 11:59 PM UTC = 6:00 ማታ - 5:59 አፍታ Ethiopian
  
  const isAfternoon = hours >= 12;
  const ethiopianHour = hours % 12 || 12;
  const period = isAfternoon ? 'ማታ' : 'አፍታ';
  
  const timeStr = `${ethiopianHour}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} ${period}`;
  return timeStr;
};

/**
 * Get work schedule from settings
 */
export const getWorkSchedule = async (): Promise<WorkSchedule> => {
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
    console.error('[ATTENDANCE] Error fetching work schedule:', error);
  }
  
  // Default schedule
  return {
    entranceTime: '08:00',
    exitTime: '17:00',
    lateThreshold: 15,
  };
};

/**
 * Save work schedule settings
 */
export const saveWorkSchedule = async (schedule: WorkSchedule): Promise<boolean> => {
  try {
    // Save each setting
    const settings = [
      { key: 'attendance.entranceTime', value: schedule.entranceTime, category: 'attendance' },
      { key: 'attendance.exitTime', value: schedule.exitTime, category: 'attendance' },
      { key: 'attendance.lateThreshold', value: schedule.lateThreshold.toString(), category: 'attendance' },
    ];
    
    for (const setting of settings) {
      // Try to update first
      const updateResponse = await fetch(`${API_BASE}/settings/${setting.key}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(setting),
      });
      
      // If not found, create new
      if (!updateResponse.ok) {
        await fetch(`${API_BASE}/settings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...setting,
            dataType: typeof setting.value === 'number' ? 'number' : 'string',
            isPublic: false,
          }),
        });
      }
    }
    
    console.log('[ATTENDANCE] Work schedule saved successfully');
    return true;
  } catch (error) {
    console.error('[ATTENDANCE] Error saving work schedule:', error);
    return false;
  }
};

/**
 * Calculate if check-in is late
 */
const isLateCheckIn = (checkInTime: Date, schedule: WorkSchedule): boolean => {
  const [entranceHour, entranceMinute] = schedule.entranceTime.split(':').map(Number);
  
  const entranceDateTime = new Date(checkInTime);
  entranceDateTime.setHours(entranceHour, entranceMinute, 0, 0);
  
  // Add late threshold
  const lateThreshold = new Date(entranceDateTime);
  lateThreshold.setMinutes(lateThreshold.getMinutes() + schedule.lateThreshold);
  
  return checkInTime > lateThreshold;
};

/**
 * Check if user already checked in today
 */
const hasCheckedInToday = async (userId: string): Promise<boolean> => {
  try {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const response = await fetch(`${API_BASE}/attendance`);
    const data = await response.json();
    
    if (data.success) {
      const todayRecord = data.data.find((record: AttendanceRecord) => 
        record.employeeId === userId && 
        record.date === today &&
        record.checkIn !== null
      );
      
      return !!todayRecord;
    }
  } catch (error) {
    console.error('[ATTENDANCE] Error checking today\'s attendance:', error);
  }
  
  return false;
};

/**
 * Record entrance time on login
 */
export const recordEntranceTime = async (
  userId: string, 
  userName: string
): Promise<void> => {
  try {
    // Check if already checked in today
    const alreadyCheckedIn = await hasCheckedInToday(userId);
    if (alreadyCheckedIn) {
      console.log('[ATTENDANCE] User already checked in today');
      return;
    }
    
    const now = getEthiopianTime();
    const schedule = await getWorkSchedule();
    const isLate = isLateCheckIn(now, schedule);
    
    const attendanceRecord: Partial<AttendanceRecord> = {
      employeeId: userId,
      employeeName: userName,
      date: now.toISOString().split('T')[0], // YYYY-MM-DD
      checkIn: now.toISOString(),
      checkOut: null,
      status: isLate ? 'late' : 'present',
      workHours: 0,
      overtimeHours: 0,
      notes: isLate ? 'Late arrival' : 'On-time arrival',
    };
    
    // Save to database
    const response = await fetch(`${API_BASE}/attendance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(attendanceRecord),
    });
    
    const result = await response.json();
    
    if (result.success) {
      console.log('[ATTENDANCE] ✓ Entrance time recorded:', {
        user: userName,
        time: formatEthiopianTime(now),
        status: isLate ? 'LATE' : 'ON TIME',
      });
      
      // Show notification
      showAttendanceNotification(isLate ? 'late' : 'present', formatEthiopianTime(now));
    }
  } catch (error) {
    console.error('[ATTENDANCE] Error recording entrance time:', error);
  }
};

/**
 * Record exit time on logout
 */
export const recordExitTime = async (
  userId: string, 
  userName: string
): Promise<void> => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const now = getEthiopianTime();
    
    // Find today's attendance record
    const response = await fetch(`${API_BASE}/attendance`);
    const data = await response.json();
    
    if (!data.success) {
      console.error('[ATTENDANCE] Failed to fetch attendance records');
      return;
    }
    
    const todayRecord = data.data.find((record: AttendanceRecord) => 
      record.employeeId === userId && 
      record.date === today &&
      record.checkIn !== null &&
      record.checkOut === null
    );
    
    if (!todayRecord) {
      console.log('[ATTENDANCE] No active check-in found for today');
      return;
    }
    
    // Calculate work hours
    const checkInTime = new Date(todayRecord.checkIn!);
    const workHours = (now.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);
    const overtimeHours = workHours > 8 ? workHours - 8 : 0;
    
    // Update record
    const recordId = todayRecord._id || todayRecord.id;
    const updateResponse = await fetch(`${API_BASE}/attendance/${recordId}`, {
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
      console.log('[ATTENDANCE] ✓ Exit time recorded:', {
        user: userName,
        time: formatEthiopianTime(now),
        workHours: workHours.toFixed(2),
        overtime: overtimeHours.toFixed(2),
      });
    }
  } catch (error) {
    console.error('[ATTENDANCE] Error recording exit time:', error);
  }
};

/**
 * Show attendance notification
 */
const showAttendanceNotification = (status: 'present' | 'late', time: string): void => {
  if (typeof window === 'undefined') return;
  
  const isOnTime = status === 'present';
  
  const icon = isOnTime 
    ? `<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
      </svg>`
    : `<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
      </svg>`;
  
  const notification = document.createElement('div');
  notification.className = `fixed top-20 right-4 z-50 px-6 py-4 rounded-lg shadow-2xl border-2 ${
    isOnTime 
      ? 'bg-green-500 border-green-600 text-white' 
      : 'bg-orange-500 border-orange-600 text-white'
  } animate-bounce`;
  
  notification.innerHTML = `
    <div class="flex items-center gap-3">
      <div class="flex-shrink-0">${icon}</div>
      <div>
        <p class="font-bold text-lg">Attendance Recorded: ${isOnTime ? 'ON TIME' : 'LATE'}</p>
        <p class="text-sm opacity-90 mt-1">Entrance Time: ${time}</p>
      </div>
    </div>
  `;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.transition = 'opacity 0.5s';
    notification.style.opacity = '0';
    setTimeout(() => notification.remove(), 500);
  }, 5000);
};

/**
 * Get all attendance records
 */
export const getAllAttendanceRecords = async (): Promise<AttendanceRecord[]> => {
  try {
    const response = await fetch(`${API_BASE}/attendance`);
    const data = await response.json();
    
    if (data.success) {
      return data.data;
    }
  } catch (error) {
    console.error('[ATTENDANCE] Error fetching records:', error);
  }
  
  return [];
};

/**
 * Get attendance records for a specific user
 */
export const getUserAttendanceRecords = async (userId: string): Promise<AttendanceRecord[]> => {
  const allRecords = await getAllAttendanceRecords();
  return allRecords.filter(record => record.employeeId === userId);
};
