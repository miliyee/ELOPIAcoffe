import { create } from 'zustand';

export type RobotStatus = 'ONLINE' | 'OFFLINE' | 'AVAILABLE' | 'BUSY' | 'CHARGING' | 'WARNING' | 'ERROR' | 'EMERGENCY_STOP';
export type MissionStatus = 'PENDING' | 'ASSIGNED' | 'NAVIGATING' | 'ARRIVED' | 'PAUSED' | 'COMPLETED' | 'CANCELLED' | 'FAILED';
export type MissionType = 'GO_TO_TABLE' | 'GO_TO_KITCHEN' | 'GO_TO_CASHIER' | 'GO_TO_CHARGER' | 'RETURN_HOME' | 'SERVICE' | 'CUSTOM';
export type SensorStatus = 'OK' | 'WARNING' | 'ERROR' | 'OFFLINE';
export type EventSeverity = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';

export interface RobotPosition {
  x: number;
  y: number;
  heading: number;
  speed: number;
  uwbAccuracy: number;
  timestamp: string;
}

export interface BatteryInfo {
  percentage: number;
  voltage: number;
  current: number;
  power: number;
  isCharging: boolean;
  temperature?: number;
  estimatedRuntime: number; // in minutes
  health: 'GOOD' | 'FAIR' | 'POOR';
  cycles: number;
}

export interface SensorInfo {
  frontToF: SensorStatus;
  rearToF: SensorStatus;
  leftToF: SensorStatus;
  rightToF: SensorStatus;
  ultrasonic: SensorStatus;
  bumper: SensorStatus;
  imu: SensorStatus;
  wheelEncoder: SensorStatus;
  loadCell: SensorStatus;
  uwb: SensorStatus;
  batterySensor: SensorStatus;
  emergencyStop: SensorStatus;
}

export interface MotorInfo {
  motorId: number;
  status: SensorStatus;
  rpm: number;
  current: number;
  temperature?: number;
  encoderStatus: SensorStatus;
  direction: 'FORWARD' | 'BACKWARD' | 'STOP';
}

export interface UWBInfo {
  connected: boolean;
  tagId: string;
  visibleAnchors: number;
  anchors: Array<{
    id: string;
    name: string;
    distance: number;
  }>;
  x: number;
  y: number;
  accuracy: number;
  lastUpdate: string;
}

export interface RobotMission {
  id: string;
  robotId: string;
  type: MissionType;
  source: string;
  destination: string;
  status: MissionStatus;
  progress: number;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  failureReason?: string;
}

export interface RobotEvent {
  id: string;
  robotId: string;
  type: string;
  severity: EventSeverity;
  message: string;
  timestamp: string;
  metadata?: any;
}

export interface RobotError {
  id: string;
  robotId: string;
  errorCode: string;
  severity: EventSeverity;
  description: string;
  timestamp: string;
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface Robot {
  id: string;
  name: string;
  status: RobotStatus;
  battery: BatteryInfo;
  position: RobotPosition;
  sensors: SensorInfo;
  motors: MotorInfo[];
  uwb: UWBInfo;
  currentMission?: RobotMission;
  connection: {
    wifi: boolean;
    signalStrength: number;
    lastHeartbeat: string;
  };
  firmware: {
    version: string;
    uptime: number; // in seconds
  };
}

export interface RobotDestination {
  id: string;
  name: string;
  type: 'TABLE' | 'KITCHEN' | 'CASHIER' | 'CHARGING' | 'WAITING' | 'CUSTOM';
  x: number;
  y: number;
  approachX: number;
  approachY: number;
  enabled: boolean;
  description?: string;
}

interface RobotState {
  // Demo mode flag
  isDemoMode: boolean;
  setDemoMode: (enabled: boolean) => void;
  
  // Robots
  robots: Map<string, Robot>;
  addRobot: (robot: Robot) => void;
  updateRobot: (robotId: string, updates: Partial<Robot>) => void;
  removeRobot: (robotId: string) => void;
  getRobot: (robotId: string) => Robot | undefined;
  
  // Missions
  missions: Map<string, RobotMission>;
  addMission: (mission: RobotMission) => void;
  updateMission: (missionId: string, updates: Partial<RobotMission>) => void;
  getMissionsByRobot: (robotId: string) => RobotMission[];
  
  // Events
  events: RobotEvent[];
  addEvent: (event: RobotEvent) => void;
  getEventsByRobot: (robotId: string) => RobotEvent[];
  
  // Errors
  errors: RobotError[];
  addError: (error: RobotError) => void;
  updateError: (errorId: string, updates: Partial<RobotError>) => void;
  getErrorsByRobot: (robotId: string) => RobotError[];
  getActiveErrors: () => RobotError[];
  
  // Destinations
  destinations: RobotDestination[];
  addDestination: (destination: RobotDestination) => void;
  updateDestination: (id: string, updates: Partial<RobotDestination>) => void;
  
  // WebSocket connection
  wsConnected: boolean;
  setWsConnected: (connected: boolean) => void;
  
  // Stats
  getStats: () => {
    total: number;
    online: number;
    offline: number;
    available: number;
    busy: number;
    charging: number;
    warning: number;
    error: number;
    emergency: number;
  };
}

export const useRobotStore = create<RobotState>((set, get) => ({
  isDemoMode: true, // Start in demo mode
  setDemoMode: (enabled) => set({ isDemoMode: enabled }),
  
  robots: new Map(),
  
  addRobot: (robot) => set((state) => {
    const newRobots = new Map(state.robots);
    newRobots.set(robot.id, robot);
    return { robots: newRobots };
  }),
  
  updateRobot: (robotId, updates) => set((state) => {
    const newRobots = new Map(state.robots);
    const existing = newRobots.get(robotId);
    if (existing) {
      newRobots.set(robotId, { ...existing, ...updates });
    }
    return { robots: newRobots };
  }),
  
  removeRobot: (robotId) => set((state) => {
    const newRobots = new Map(state.robots);
    newRobots.delete(robotId);
    return { robots: newRobots };
  }),
  
  getRobot: (robotId) => {
    return get().robots.get(robotId);
  },
  
  missions: new Map(),
  
  addMission: (mission) => set((state) => {
    const newMissions = new Map(state.missions);
    newMissions.set(mission.id, mission);
    return { missions: newMissions };
  }),
  
  updateMission: (missionId, updates) => set((state) => {
    const newMissions = new Map(state.missions);
    const existing = newMissions.get(missionId);
    if (existing) {
      newMissions.set(missionId, { ...existing, ...updates });
    }
    return { missions: newMissions };
  }),
  
  getMissionsByRobot: (robotId) => {
    return Array.from(get().missions.values())
      .filter(m => m.robotId === robotId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
  
  events: [],
  
  addEvent: (event) => set((state) => ({
    events: [event, ...state.events].slice(0, 1000) // Keep last 1000 events
  })),
  
  getEventsByRobot: (robotId) => {
    return get().events.filter(e => e.robotId === robotId);
  },
  
  errors: [],
  
  addError: (error) => set((state) => ({
    errors: [error, ...state.errors]
  })),
  
  updateError: (errorId, updates) => set((state) => ({
    errors: state.errors.map(e => e.id === errorId ? { ...e, ...updates } : e)
  })),
  
  getErrorsByRobot: (robotId) => {
    return get().errors.filter(e => e.robotId === robotId);
  },
  
  getActiveErrors: () => {
    return get().errors.filter(e => e.status === 'ACTIVE');
  },
  
  destinations: [],
  
  addDestination: (destination) => set((state) => ({
    destinations: [...state.destinations, destination]
  })),
  
  updateDestination: (id, updates) => set((state) => ({
    destinations: state.destinations.map(d => d.id === id ? { ...d, ...updates } : d)
  })),
  
  wsConnected: false,
  setWsConnected: (connected) => set({ wsConnected: connected }),
  
  getStats: () => {
    const robots = Array.from(get().robots.values());
    return {
      total: robots.length,
      online: robots.filter(r => r.status === 'ONLINE' || r.status === 'AVAILABLE' || r.status === 'BUSY').length,
      offline: robots.filter(r => r.status === 'OFFLINE').length,
      available: robots.filter(r => r.status === 'AVAILABLE').length,
      busy: robots.filter(r => r.status === 'BUSY').length,
      charging: robots.filter(r => r.status === 'CHARGING').length,
      warning: robots.filter(r => r.status === 'WARNING').length,
      error: robots.filter(r => r.status === 'ERROR').length,
      emergency: robots.filter(r => r.status === 'EMERGENCY_STOP').length,
    };
  },
}));
