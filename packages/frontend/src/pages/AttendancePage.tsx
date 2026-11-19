import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { userAPI } from '../services/api';
import { formatEthiopianDate, formatEthiopianTime } from '../utils/ethiopianCalendar';
import { getAllAttendanceRecords } from '../services/autoAttendance';
import { ElopiaLogo } from '../components/ElopiaLogo';

interface User {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  role: string;
  status: string;
}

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

const AttendancePage: React.FC = () => {
  const currentUser = useAuthStore((state) => state.user);
  const [users, setUsers] = useState<User[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Map<string, AttendanceRecord[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Work schedule settings (editable)
  const [workStartTime, setWorkStartTime] = useState<string>('08:00');
  const [workEndTime, setWorkEndTime] = useState<string>('17:00');
  const [lateThresholdMinutes, setLateThresholdMinutes] = useState<number>(15);

  // Load settings from API on mount
  useEffect(() => {
    loadSettingsFromAPI();
  }, []);

  const loadSettingsFromAPI = async () => {
    try {
      const API_BASE = window.location.hostname === 'localhost' 
        ? 'http://localhost:3001/api'
        : 'https://elopiacoffe.onrender.com/api';
      
      const response = await fetch(`${API_BASE}/settings?category=attendance`);
      const data = await response.json();
      
      if (data.success && data.data.length > 0) {
        const settings = data.data.reduce((acc: any, setting: any) => {
          acc[setting.key] = setting.value;
          return acc;
        }, {});
        
        setWorkStartTime(settings['attendance.entranceTime'] || '08:00');
        setWorkEndTime(settings['attendance.exitTime'] || '17:00');
        setLateThresholdMinutes(parseInt(settings['attendance.lateThreshold']) || 15);
        
        console.log('[ATTENDANCE PAGE] ✓ Loaded settings from API:', settings);
      }
    } catch (error) {
      console.error('[ATTENDANCE PAGE] Error loading settings:', error);
    }
  };

  // Save settings to API
  const saveSettings = async () => {
    try {
      const API_BASE = window.location.hostname === 'localhost' 
        ? 'http://localhost:3001/api'
        : 'https://elopiacoffe.onrender.com/api';
      
      // Update each setting via API
      const settingsToUpdate = [
        { key: 'attendance.entranceTime', value: workStartTime },
        { key: 'attendance.exitTime', value: workEndTime },
        { key: 'attendance.lateThreshold', value: lateThresholdMinutes.toString() },
      ];
      
      for (const setting of settingsToUpdate) {
        await fetch(`${API_BASE}/settings/${setting.key}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: setting.value }),
        });
      }
      
      console.log('[ATTENDANCE PAGE] ✓ Settings saved to API');
      setShowSettings(false);
      loadAttendanceRecords();
    } catch (error) {
      console.error('[ATTENDANCE PAGE] Error saving settings:', error);
    }
  };

  useEffect(() => {
    loadUsers();
    loadAttendanceRecords();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await userAPI.getAll();
      const fetchedUsers = response.data.data.map((u: any) => ({
        id: u._id || u.id, // Use MongoDB _id or fallback to id
        username: u.username,
        firstName: u.first_name || u.firstName,
        lastName: u.last_name || u.lastName,
        role: u.role,
        status: u.status,
      }));
      setUsers(fetchedUsers);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAttendanceRecords = async () => {
    try {
      console.log('[ATTENDANCE PAGE] 🔄 Loading attendance records from API...');
      const storedRecords = await getAllAttendanceRecords();
      const recordsMap = new Map<string, AttendanceRecord[]>();
      
      Object.entries(storedRecords).forEach(([userId, records]) => {
        recordsMap.set(userId, records);
      });
      
      setAttendanceRecords(recordsMap);
      console.log('[ATTENDANCE PAGE] ✓ Loaded', recordsMap.size, 'user records from API');
    } catch (error) {
      console.error('[ATTENDANCE PAGE] Error loading records:', error);
    }
  };

  const getTodayRecord = (userId: string) => {
    const records = attendanceRecords.get(userId) || [];
    const today = new Date().toDateString();
    return records.find(r => new Date(r.checkIn).toDateString() === today);
  };

  const getStats = (userId: string) => {
    const records = attendanceRecords.get(userId) || [];
    const present = records.filter(r => r.status === 'present').length;
    const late = records.filter(r => r.status === 'late').length;
    const absent = records.filter(r => r.status === 'absent').length;
    const totalWorkHours = records.reduce((sum, r) => sum + r.workHours, 0);
    return { present, late, absent, totalWorkHours, total: records.length };
  };

  const categorizeUsers = () => {
    const present: User[] = [];
    const late: User[] = [];
    const absent: User[] = [];

    users.forEach(user => {
      const todayRecord = getTodayRecord(user.id);
      if (!todayRecord) {
        absent.push(user);
      } else if (todayRecord.status === 'late') {
        late.push(user);
      } else if (todayRecord.status === 'present') {
        present.push(user);
      }
    });

    return { present, late, absent };
  };

  const { present: presentUsers, late: lateUsers, absent: absentUsers } = categorizeUsers();

  const renderAttendanceHistory = (userId: string) => {
    const records = attendanceRecords.get(userId) || [];
    return (
      <div>
        <h4 className="text-sm font-bold text-gray-900 mb-3 uppercase tracking-wider">Complete Attendance Records</h4>
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Day</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Check-In</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Check-Out</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Hours</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {records.slice(0, 30).map((record, idx) => {
                const recordDate = new Date(record.checkIn);
                const ethDate = formatEthiopianDate(recordDate, false);
                return (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-900 font-medium">{ethDate}</td>
                    <td className="px-4 py-3 text-gray-600">{recordDate.toLocaleDateString('en-US', { weekday: 'short' })}</td>
                    <td className="px-4 py-3 text-center text-gray-900 font-medium">
                      {formatEthiopianTime(record.checkIn).slice(0, 8)}
                    </td>
                    <td className="px-4 py-3 text-center text-gray-900">
                      {record.checkOut ? formatEthiopianTime(record.checkOut).slice(0, 8) : '—'}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-gray-900">
                      {record.workHours > 0 ? `${record.workHours.toFixed(1)}h` : '—'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                        record.status === 'present' 
                          ? 'bg-orange-100 text-orange-700' 
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {record.status === 'present' ? '✓ On Time' : '⚠ Late'}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {records.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                    No attendance records found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {records.length > 30 && (
          <p className="text-xs text-gray-500 mt-2 text-center">Showing last 30 records</p>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="w-full px-4 lg:px-8 py-6 lg:py-8">
        {/* Header with Settings Button */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 lg:p-8 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <ElopiaLogo size="md" showGlow />
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Attendance Management</h1>
                <p className="text-sm text-gray-500 mt-1">ELOPIA Coffee - {formatEthiopianDate(new Date())}</p>
              </div>
            </div>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="hidden lg:inline">Settings</span>
            </button>
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="bg-white rounded-lg shadow-lg border-2 border-orange-200 p-6 mb-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">⚙️ Work Schedule Settings</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Entrance Time</label>
                <input
                  type="time"
                  value={workStartTime}
                  onChange={(e) => setWorkStartTime(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Exit Time</label>
                <input
                  type="time"
                  value={workEndTime}
                  onChange={(e) => setWorkEndTime(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Late Threshold (minutes)</label>
                <input
                  type="number"
                  value={lateThresholdMinutes}
                  onChange={(e) => setLateThresholdMinutes(parseInt(e.target.value) || 0)}
                  min="0"
                  max="60"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={saveSettings}
                className="px-6 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-semibold transition-colors"
              >
                Save Settings
              </button>
              <button
                onClick={() => setShowSettings(false)}
                className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-semibold transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Work Schedule & Stats Combined */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Work Schedule */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Work Schedule</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-gray-100">
                <span className="text-sm text-gray-600">Entrance Time</span>
                <span className="text-lg font-bold text-gray-900">{workStartTime}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-100">
                <span className="text-sm text-gray-600">Exit Time</span>
                <span className="text-lg font-bold text-gray-900">{workEndTime}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-gray-600">Grace Period</span>
                <span className="text-lg font-bold text-gray-900">{lateThresholdMinutes} min</span>
              </div>
            </div>
          </div>

          {/* Statistics */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Today's Overview</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Total Staff</p>
                <p className="text-3xl font-bold text-gray-900">{users.length}</p>
              </div>
              <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-100">
                <p className="text-sm text-orange-600 mb-1">Present</p>
                <p className="text-3xl font-bold text-orange-600">{presentUsers.length}</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Late</p>
                <p className="text-3xl font-bold text-gray-900">{lateUsers.length}</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Absent</p>
                <p className="text-3xl font-bold text-gray-900">{absentUsers.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Staff List - Table Format */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="bg-gray-50 border-b border-gray-200 px-6 py-4">
            <h2 className="text-lg font-semibold text-gray-900">Staff Attendance</h2>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Employee</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Check-In</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {/* Present Staff */}
                {presentUsers.map(user => {
                  const todayRecord = getTodayRecord(user.id);
                  const stats = getStats(user.id);
                  const isExpanded = selectedUserId === user.id;
                  
                  return (
                    <React.Fragment key={user.id}>
                      <tr className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-orange-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
                              {user.firstName[0]}{user.lastName[0]}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{user.firstName} {user.lastName}</p>
                              <p className="text-sm text-gray-500">@{user.username}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-700">{user.role}</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                            Present
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {todayRecord && (
                            <span className="text-sm font-medium text-gray-900">
                              {formatEthiopianTime(todayRecord.checkIn).slice(0, 8)}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => setSelectedUserId(isExpanded ? null : user.id)}
                            className="text-orange-600 hover:text-orange-700 font-medium text-sm"
                          >
                            {isExpanded ? 'Hide' : 'View'}
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-orange-50">
                          <td colSpan={5} className="px-6 py-6">
                            {/* Stats Summary */}
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Present Days</p>
                                <p className="text-2xl font-bold text-orange-600">{stats.present}</p>
                              </div>
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Late Days</p>
                                <p className="text-2xl font-bold text-gray-600">{stats.late}</p>
                              </div>
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Absent Days</p>
                                <p className="text-2xl font-bold text-gray-600">{stats.absent}</p>
                              </div>
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Total Hours</p>
                                <p className="text-2xl font-bold text-orange-600">{stats.totalWorkHours.toFixed(1)}h</p>
                              </div>
                            </div>
                            {renderAttendanceHistory(user.id)}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}

                {/* Late Staff */}
                {lateUsers.map(user => {
                  const todayRecord = getTodayRecord(user.id);
                  const stats = getStats(user.id);
                  const isExpanded = selectedUserId === user.id;
                  
                  return (
                    <React.Fragment key={user.id}>
                      <tr className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-400 flex items-center justify-center text-white font-semibold flex-shrink-0">
                              {user.firstName[0]}{user.lastName[0]}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{user.firstName} {user.lastName}</p>
                              <p className="text-sm text-gray-500">@{user.username}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-700">{user.role}</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                            Late
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {todayRecord && (
                            <span className="text-sm font-medium text-gray-900">
                              {formatEthiopianTime(todayRecord.checkIn).slice(0, 8)}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => setSelectedUserId(isExpanded ? null : user.id)}
                            className="text-orange-600 hover:text-orange-700 font-medium text-sm"
                          >
                            {isExpanded ? 'Hide' : 'View'}
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-gray-50">
                          <td colSpan={5} className="px-6 py-6">
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Present Days</p>
                                <p className="text-2xl font-bold text-orange-600">{stats.present}</p>
                              </div>
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Late Days</p>
                                <p className="text-2xl font-bold text-gray-600">{stats.late}</p>
                              </div>
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Absent Days</p>
                                <p className="text-2xl font-bold text-gray-600">{stats.absent}</p>
                              </div>
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Total Hours</p>
                                <p className="text-2xl font-bold text-orange-600">{stats.totalWorkHours.toFixed(1)}h</p>
                              </div>
                            </div>
                            {renderAttendanceHistory(user.id)}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}

                {/* Absent Staff */}
                {absentUsers.map(user => {
                  const stats = getStats(user.id);
                  const isExpanded = selectedUserId === user.id;
                  
                  return (
                    <React.Fragment key={user.id}>
                      <tr className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 font-semibold flex-shrink-0">
                              {user.firstName[0]}{user.lastName[0]}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{user.firstName} {user.lastName}</p>
                              <p className="text-sm text-gray-500">@{user.username}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-700">{user.role}</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
                            Absent
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="text-sm text-gray-400">—</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => setSelectedUserId(isExpanded ? null : user.id)}
                            className="text-orange-600 hover:text-orange-700 font-medium text-sm"
                          >
                            {isExpanded ? 'Hide' : 'View'}
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-gray-50">
                          <td colSpan={5} className="px-6 py-6">
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Present Days</p>
                                <p className="text-2xl font-bold text-orange-600">{stats.present}</p>
                              </div>
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Late Days</p>
                                <p className="text-2xl font-bold text-gray-600">{stats.late}</p>
                              </div>
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Absent Days</p>
                                <p className="text-2xl font-bold text-gray-600">{stats.absent}</p>
                              </div>
                              <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Total Hours</p>
                                <p className="text-2xl font-bold text-orange-600">{stats.totalWorkHours.toFixed(1)}h</p>
                              </div>
                            </div>
                            {renderAttendanceHistory(user.id)}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>

            {/* Empty State */}
            {users.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500">No staff members found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendancePage;
