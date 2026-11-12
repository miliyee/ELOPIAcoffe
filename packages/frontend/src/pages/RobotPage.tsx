import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useRobotStore, Robot, RobotMission } from '../store/robotStore';
import { startDemoSimulation, stopDemoSimulation, executeMockCommand } from '../services/robotMock';
import { robotAPI } from '../services/api';
import { ElopiaLogo } from '../components/ElopiaLogo';

const RobotPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const {
    isDemoMode,
    robots,
    getStats,
    missions,
    events,
    errors,
    destinations,
    wsConnected,
  } = useRobotStore();
  
  const [selectedRobotId, setSelectedRobotId] = useState<string | null>(null);
  const [showControlPanel, setShowControlPanel] = useState(false);
  const [showEmergencyConfirm, setShowEmergencyConfirm] = useState(false);
  const [selectedDestination, setSelectedDestination] = useState<string>('');
  const [viewMode, setViewMode] = useState<'dashboard' | 'telemetry' | 'missions' | 'diagnostics'>('dashboard');
  
  const stats = getStats();
  const robotList = Array.from(robots.values());
  const selectedRobot = selectedRobotId ? robots.get(selectedRobotId) : robotList[0];
  
  // Initialize demo mode on mount
  useEffect(() => {
    if (isDemoMode) {
      startDemoSimulation();
    }
    
    return () => {
      if (isDemoMode) {
        stopDemoSimulation();
      }
    };
  }, [isDemoMode]);
  
  const handleSendCommand = (command: string, params?: any) => {
    if (!selectedRobot) return;
    
    if (isDemoMode) {
      executeMockCommand(selectedRobot.id, command, params);
    } else {
      robotAPI.sendCommand(selectedRobot.id, command, params)
        .then(() => console.log(`Command ${command} sent`))
        .catch(err => console.error('Failed to send command:', err));
    }
  };
  
  const handleEmergencyStop = () => {
    if (!selectedRobot) return;
    setShowEmergencyConfirm(false);
    handleSendCommand('EMERGENCY_STOP');
  };
  
  const getStatusColor = (status: string) => {
    const colors = {
      ONLINE: 'from-orange-400 to-orange-500',
      AVAILABLE: 'from-orange-400 to-orange-500',
      BUSY: 'from-orange-400 to-orange-500',
      CHARGING: 'from-orange-400 to-orange-500',
      WARNING: 'from-orange-400 to-red-400',
      ERROR: 'from-red-500 to-orange-600',
      EMERGENCY_STOP: 'from-red-600 to-orange-700',
      OFFLINE: 'from-gray-400 to-gray-500',
    };
    return colors[status as keyof typeof colors] || 'from-gray-400 to-gray-500';
  };
  
  const getBatteryColor = (percentage: number) => {
    if (percentage > 50) return 'from-orange-400 to-orange-500';
    if (percentage > 20) return 'from-orange-400 to-orange-500';
    return 'from-red-500 to-orange-600';
  };
  
  const formatUptime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-gray-900 to-black pb-24">
      <div className="w-full px-4 lg:px-8 py-6 lg:py-8">
        {/* Demo Mode Banner */}
        {isDemoMode && (
          <div className="mb-6 p-4 bg-gradient-to-r from-orange-500/10 to-orange-500/10 border border-orange-500/30 rounded-xl backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
              <div className="flex-1">
                <p className="font-bold text-white text-lg">DEMO MODE - Simulation Active</p>
                <p className="text-orange-300 text-sm">Simulated robot data • No physical hardware connected</p>
              </div>
            </div>
          </div>
        )}
        
        {/* Futuristic Header */}
        <div className="relative mb-6 p-6 lg:p-8 bg-gradient-to-r from-slate-800/50 to-gray-900/50 rounded-2xl border border-orange-500/30 backdrop-blur-xl overflow-hidden">
          {/* Animated Background */}
          <div className="absolute inset-0 bg-gradient-to-r from-orange-500/5 via-orange-500/5 to-orange-500/5 animate-pulse"></div>
          
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* ELOPIA Logo + Robot Icon */}
              <ElopiaLogo size="md" />
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-orange-500 rounded-2xl blur-xl opacity-50 animate-pulse"></div>
                <div className="relative p-4 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl shadow-2xl">
                  <svg className="w-8 h-8 lg:w-10 lg:h-10 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <rect x="4" y="8" width="16" height="12" rx="2"></rect>
                    <path d="M12 8V5"></path>
                    <circle cx="12" cy="3" r="1"></circle>
                    <circle cx="9" cy="13" r="1"></circle>
                    <circle cx="15" cy="13" r="1"></circle>
                    <path d="M8 17h8"></path>
                  </svg>
                </div>
              </div>
              
              <div>
                <h1 className="text-3xl lg:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600">
                  ROBOTICS CONTROL CENTER
                </h1>
                <p className="text-sm lg:text-base text-gray-400 mt-1 font-mono">
                  ELOPIA Coffee - Advanced Autonomous Systems
                </p>
              </div>
            </div>
            
            {/* Connection Status - Futuristic */}
            <div className="flex items-center gap-3">
              <div className={`relative px-4 py-2 rounded-lg border ${
                wsConnected 
                  ? 'bg-orange-500/10 border-orange-500/30' 
                  : 'bg-red-500/10 border-red-500/30'
              }`}>
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${
                    wsConnected ? 'bg-orange-400' : 'bg-red-400'
                  } ${wsConnected ? 'animate-pulse' : ''}`}></div>
                  <span className={`text-sm font-bold ${
                    wsConnected ? 'text-orange-400' : 'text-red-400'
                  }`}>
                    {wsConnected ? 'LIVE' : 'OFFLINE'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* System Status Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 lg:gap-4 mb-6">
          {/* Total Robots */}
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-400/20 to-orange-500/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative bg-gradient-to-br from-slate-800/80 to-gray-900/80 border border-orange-500/30 rounded-xl p-4 backdrop-blur-sm">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Total Units</p>
              <p className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-500">{stats.total}</p>
            </div>
          </div>
          
          {/* Online */}
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-400/20 to-orange-500/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative bg-gradient-to-br from-slate-800/80 to-gray-900/80 border border-orange-500/30 rounded-xl p-4 backdrop-blur-sm">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Online</p>
              <p className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-500">{stats.online}</p>
            </div>
          </div>
          
          {/* Available */}
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-400/20 to-orange-500/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative bg-gradient-to-br from-slate-800/80 to-gray-900/80 border border-orange-500/30 rounded-xl p-4 backdrop-blur-sm">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Available</p>
              <p className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-500">{stats.available}</p>
            </div>
          </div>
          
          {/* Busy */}
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-400/20 to-orange-500/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative bg-gradient-to-br from-slate-800/80 to-gray-900/80 border border-orange-500/30 rounded-xl p-4 backdrop-blur-sm">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">In Mission</p>
              <p className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-500">{stats.busy}</p>
            </div>
          </div>
          
          {/* Charging */}
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-400/20 to-orange-500/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative bg-gradient-to-br from-slate-800/80 to-gray-900/80 border border-orange-500/30 rounded-xl p-4 backdrop-blur-sm">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Charging</p>
              <p className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-500">{stats.charging}</p>
            </div>
          </div>
        </div>
        
        {/* View Mode Selector - Futuristic Tabs */}
        <div className="mb-6 p-2 bg-slate-800/50 border border-orange-500/30 rounded-xl backdrop-blur-sm">
          <div className="flex gap-2 overflow-x-auto">
            {(['dashboard', 'telemetry', 'missions', 'diagnostics'] as const).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`relative px-6 py-3 rounded-lg font-bold text-sm whitespace-nowrap transition-all ${
                  viewMode === mode
                    ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/50'
                    : 'text-gray-400 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                {mode.toUpperCase()}
                {viewMode === mode && (
                  <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-orange-500 rounded-lg blur opacity-50 -z-10"></div>
                )}
              </button>
            ))}
          </div>
        </div>
        
        {/* Main Content */}
        {viewMode === 'dashboard' && selectedRobot && (
          <RobotDashboardView
            robot={selectedRobot}
            onSendCommand={handleSendCommand}
            onEmergencyStop={() => setShowEmergencyConfirm(true)}
            getBatteryColor={getBatteryColor}
            getStatusColor={getStatusColor}
          />
        )}
        
        {/* Emergency Stop Modal - Futuristic */}
        {showEmergencyConfirm && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="relative max-w-md w-full">
              {/* Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-orange-600 rounded-2xl blur-2xl opacity-50"></div>
              
              {/* Modal Content */}
              <div className="relative bg-gradient-to-br from-slate-800 to-gray-900 border-2 border-red-500/50 rounded-2xl p-8 shadow-2xl">
                <div className="text-center">
                  {/* Icon */}
                  <div className="mb-6 inline-block relative">
                    <div className="absolute inset-0 bg-red-500 rounded-full blur-xl animate-pulse"></div>
                    <div className="relative p-5 bg-gradient-to-br from-red-500 to-orange-600 rounded-full">
                      <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    </div>
                  </div>
                  
                  <h3 className="text-3xl font-black text-white mb-3">EMERGENCY STOP</h3>
                  <p className="text-gray-300 mb-8 text-lg">
                    This will immediately halt all robot operations. Confirm to proceed.
                  </p>
                  
                  <div className="flex gap-4">
                    <button
                      onClick={() => setShowEmergencyConfirm(false)}
                      className="flex-1 px-6 py-4 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-xl transition-all"
                    >
                      CANCEL
                    </button>
                    <button
                      onClick={handleEmergencyStop}
                      className="flex-1 px-6 py-4 bg-gradient-to-r from-red-500 to-orange-600 hover:from-red-600 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg shadow-red-500/50 transition-all"
                    >
                      STOP NOW
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Futuristic Dashboard View
const RobotDashboardView: React.FC<{
  robot: Robot;
  onSendCommand: (command: string, params?: any) => void;
  onEmergencyStop: () => void;
  getBatteryColor: (percentage: number) => string;
  getStatusColor: (status: string) => string;
}> = ({ robot, onSendCommand, onEmergencyStop, getBatteryColor, getStatusColor }) => {
  
  return (
    <div className="space-y-6">
      {/* Robot Status Card - Futuristic */}
      <div className="relative group">
        {/* Glow Effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-orange-400/10 via-orange-500/10 to-orange-500/10 rounded-2xl blur-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
        
        <div className="relative bg-gradient-to-br from-slate-800/80 to-gray-900/80 border border-orange-500/30 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Robot Avatar - Futuristic */}
            <div className="flex-shrink-0">
              <div className="relative w-32 h-32 lg:w-40 lg:h-40 mx-auto">
                {/* Rotating Border */}
                <div className="absolute inset-0 bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 rounded-3xl animate-spin" style={{ animationDuration: '3s' }}></div>
                <div className="absolute inset-1 bg-gradient-to-br from-slate-800 to-gray-900 rounded-3xl flex items-center justify-center">
                  <svg className="w-16 h-16 lg:w-20 lg:h-20 text-orange-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <rect x="4" y="8" width="16" height="12" rx="2"></rect>
                    <path d="M12 8V5"></path>
                    <circle cx="12" cy="3" r="1"></circle>
                    <circle cx="9" cy="13" r="1"></circle>
                    <circle cx="15" cy="13" r="1"></circle>
                    <path d="M8 17h8"></path>
                  </svg>
                </div>
              </div>
              <p className="text-center text-sm font-mono font-bold text-orange-400 mt-3">{robot.id}</p>
            </div>
            
            {/* Robot Details */}
            <div className="flex-1">
              <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-500 mb-6">
                {robot.name}
              </h2>
              
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Status */}
                <div className="relative group/stat">
                  <div className={`absolute inset-0 bg-gradient-to-r ${getStatusColor(robot.status)} rounded-xl blur opacity-0 group-hover/stat:opacity-50 transition-opacity`}></div>
                  <div className="relative bg-slate-900/50 border border-gray-700 rounded-xl p-4">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Status</p>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${getStatusColor(robot.status)} animate-pulse`}></div>
                      <span className="text-sm font-bold text-white">{robot.status}</span>
                    </div>
                  </div>
                </div>
                
                {/* Battery */}
                <div className="relative group/stat">
                  <div className={`absolute inset-0 bg-gradient-to-r ${getBatteryColor(robot.battery.percentage)} rounded-xl blur opacity-0 group-hover/stat:opacity-50 transition-opacity`}></div>
                  <div className="relative bg-slate-900/50 border border-gray-700 rounded-xl p-4">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Battery</p>
                    <p className={`text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r ${getBatteryColor(robot.battery.percentage)}`}>
                      {robot.battery.percentage.toFixed(0)}%
                    </p>
                  </div>
                </div>
                
                {/* Position */}
                <div className="relative group/stat">
                  <div className="absolute inset-0 bg-gradient-to-r from-orange-400/20 to-orange-500/20 rounded-xl blur opacity-0 group-hover/stat:opacity-50 transition-opacity"></div>
                  <div className="relative bg-slate-900/50 border border-gray-700 rounded-xl p-4">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Position</p>
                    <p className="text-sm font-mono font-bold text-orange-400">
                      X:{robot.position.x.toFixed(1)} Y:{robot.position.y.toFixed(1)}
                    </p>
                  </div>
                </div>
                
                {/* Speed */}
                <div className="relative group/stat">
                  <div className="absolute inset-0 bg-gradient-to-r from-orange-400/20 to-orange-500/20 rounded-xl blur opacity-0 group-hover/stat:opacity-50 transition-opacity"></div>
                  <div className="relative bg-slate-900/50 border border-gray-700 rounded-xl p-4">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Speed</p>
                    <p className="text-sm font-mono font-bold text-orange-400">
                      {robot.position.speed.toFixed(2)} m/s
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Current Mission */}
              {robot.currentMission && (
                <div className="mt-6 relative group/mission">
                  <div className="absolute inset-0 bg-gradient-to-r from-orange-400/20 to-orange-500/20 rounded-xl blur opacity-50"></div>
                  <div className="relative bg-slate-900/50 border border-orange-500/30 rounded-xl p-4 backdrop-blur-sm">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-xs font-semibold text-orange-400 uppercase tracking-wider">Active Mission</p>
                        <p className="text-lg font-bold text-white mt-1">
                          {robot.currentMission.destination}
                        </p>
                        <p className="text-sm text-gray-400">{robot.currentMission.status}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-500">
                          {robot.currentMission.progress.toFixed(0)}%
                        </p>
                      </div>
                    </div>
                    {/* Progress Bar */}
                    <div className="relative w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 transition-all duration-500 relative"
                        style={{ width: `${robot.currentMission.progress}%` }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent animate-pulse"></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Control Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <div className="relative bg-gradient-to-br from-slate-800/80 to-gray-900/80 border border-orange-500/30 rounded-2xl p-6 backdrop-blur-sm">
          <h3 className="text-xl font-bold text-orange-400 mb-4 uppercase tracking-wider">Quick Controls</h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onSendCommand('START')}
              className="relative group/btn px-4 py-3 bg-slate-900 border border-orange-500/30 rounded-xl text-orange-400 font-bold hover:bg-orange-500/10 transition-all"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-orange-400/0 to-orange-500/0 rounded-xl blur group-hover/btn:from-orange-400/20 group-hover/btn:to-orange-500/20 transition-all"></div>
              <span className="relative">START</span>
            </button>
            
            <button
              onClick={() => onSendCommand('PAUSE')}
              className="relative group/btn px-4 py-3 bg-slate-900 border border-orange-500/30 rounded-xl text-orange-400 font-bold hover:bg-orange-500/10 transition-all"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-orange-400/0 to-orange-500/0 rounded-xl blur group-hover/btn:from-orange-400/20 group-hover/btn:to-orange-500/20 transition-all"></div>
              <span className="relative">PAUSE</span>
            </button>
            
            <button
              onClick={() => onSendCommand('RETURN_HOME')}
              className="relative group/btn px-4 py-3 bg-slate-900 border border-orange-500/30 rounded-xl text-orange-400 font-bold hover:bg-orange-500/10 transition-all"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-orange-400/0 to-orange-500/0 rounded-xl blur group-hover/btn:from-orange-400/20 group-hover/btn:to-orange-500/20 transition-all"></div>
              <span className="relative">RETURN HOME</span>
            </button>
            
            <button
              onClick={onEmergencyStop}
              className="relative group/btn px-4 py-3 bg-slate-900 border border-red-500/50 rounded-xl text-red-400 font-bold hover:bg-red-500/10 transition-all"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-red-500/0 to-orange-600/0 rounded-xl blur group-hover/btn:from-red-500/30 group-hover/btn:to-orange-600/30 transition-all"></div>
              <span className="relative">E-STOP</span>
            </button>
          </div>
        </div>

        {/* System Info */}
        <div className="relative bg-gradient-to-br from-slate-800/80 to-gray-900/80 border border-orange-500/30 rounded-2xl p-6 backdrop-blur-sm">
          <h3 className="text-xl font-bold text-orange-400 mb-4 uppercase tracking-wider">System Status</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg border border-gray-700">
              <span className="text-sm text-gray-400 font-mono">Voltage</span>
              <span className="text-sm font-bold text-orange-400">{robot.battery.voltage.toFixed(1)}V</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg border border-gray-700">
              <span className="text-sm text-gray-400 font-mono">Temperature</span>
              <span className="text-sm font-bold text-orange-400">{robot.battery.temperature.toFixed(1)}°C</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg border border-gray-700">
              <span className="text-sm text-gray-400 font-mono">Heading</span>
              <span className="text-sm font-bold text-orange-400">{robot.position.heading.toFixed(0)}°</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RobotPage;
