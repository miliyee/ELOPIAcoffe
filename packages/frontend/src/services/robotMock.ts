/**
 * 🧪 DEMO MODE - Mock Robot Service
 * Simulates robot behavior for demonstration without physical hardware
 */

import { Robot, RobotMission, RobotEvent, useRobotStore } from '../store/robotStore';

let simulationInterval: number | null = null;

// Mock robot data
const createMockRobot = (): Robot => ({
  id: 'ROBOT-01',
  name: 'Waiter Robot 01',
  status: 'AVAILABLE',
  battery: {
    percentage: 82,
    voltage: 12.4,
    current: 3.2,
    power: 39.7,
    isCharging: false,
    temperature: 28,
    estimatedRuntime: 135, // minutes
    health: 'GOOD',
    cycles: 45,
  },
  position: {
    x: 425,
    y: 318,
    heading: 87,
    speed: 0,
    uwbAccuracy: 12,
    timestamp: new Date().toISOString(),
  },
  sensors: {
    frontToF: 'OK',
    rearToF: 'OK',
    leftToF: 'OK',
    rightToF: 'OK',
    ultrasonic: 'OK',
    bumper: 'OK',
    imu: 'OK',
    wheelEncoder: 'OK',
    loadCell: 'OK',
    uwb: 'OK',
    batterySensor: 'OK',
    emergencyStop: 'OK',
  },
  motors: [
    { motorId: 1, status: 'OK', rpm: 112, current: 0.8, encoderStatus: 'OK', direction: 'STOP' },
    { motorId: 2, status: 'OK', rpm: 110, current: 0.8, encoderStatus: 'OK', direction: 'STOP' },
    { motorId: 3, status: 'OK', rpm: 111, current: 0.8, encoderStatus: 'OK', direction: 'STOP' },
    { motorId: 4, status: 'OK', rpm: 109, current: 0.8, encoderStatus: 'OK', direction: 'STOP' },
  ],
  uwb: {
    connected: true,
    tagId: 'TAG-01',
    visibleAnchors: 5,
    anchors: [
      { id: 'A01', name: 'TABLE-01', distance: 425 },
      { id: 'A02', name: 'TABLE-02', distance: 382 },
      { id: 'A03', name: 'KITCHEN', distance: 512 },
      { id: 'A04', name: 'CASHIER', distance: 290 },
      { id: 'A05', name: 'DOCK', distance: 640 },
    ],
    x: 425,
    y: 318,
    accuracy: 12,
    lastUpdate: new Date().toISOString(),
  },
  connection: {
    wifi: true,
    signalStrength: -58,
    lastHeartbeat: new Date().toISOString(),
  },
  firmware: {
    version: 'v1.0.0',
    uptime: 7245, // seconds
  },
});

// Simulate robot movement
const simulateMovement = (robot: Robot, destination: { x: number; y: number }) => {
  const dx = destination.x - robot.position.x;
  const dy = destination.y - robot.position.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  if (distance < 5) {
    // Arrived
    return {
      x: destination.x,
      y: destination.y,
      speed: 0,
      arrived: true,
    };
  }
  
  // Move towards destination
  const speed = 0.35; // m/s
  const step = 3; // cm per update
  const angle = Math.atan2(dy, dx);
  
  return {
    x: robot.position.x + step * Math.cos(angle),
    y: robot.position.y + step * Math.sin(angle),
    heading: (angle * 180 / Math.PI + 360) % 360,
    speed,
    arrived: false,
  };
};

// Start demo simulation
export const startDemoSimulation = () => {
  const store = useRobotStore.getState();
  
  // Initialize mock robot
  const mockRobot = createMockRobot();
  store.addRobot(mockRobot);
  
  // Add mock destinations
  const destinations = [
    { id: 'TABLE-01', name: 'Table 01', type: 'TABLE' as const, x: 200, y: 200, approachX: 200, approachY: 200, enabled: true },
    { id: 'TABLE-02', name: 'Table 02', type: 'TABLE' as const, x: 500, y: 200, approachX: 500, approachY: 200, enabled: true },
    { id: 'TABLE-03', name: 'Table 03', type: 'TABLE' as const, x: 200, y: 400, approachX: 200, approachY: 400, enabled: true },
    { id: 'TABLE-04', name: 'Table 04', type: 'TABLE' as const, x: 500, y: 400, approachX: 500, approachY: 400, enabled: true },
    { id: 'KITCHEN', name: 'Kitchen', type: 'KITCHEN' as const, x: 350, y: 100, approachX: 350, approachY: 100, enabled: true },
    { id: 'CASHIER', name: 'Cashier', type: 'CASHIER' as const, x: 350, y: 500, approachX: 350, approachY: 500, enabled: true },
    { id: 'CHARGING', name: 'Charging Station', type: 'CHARGING' as const, x: 50, y: 550, approachX: 50, approachY: 550, enabled: true },
  ];
  
  destinations.forEach(d => store.addDestination(d));
  
  // Add initial event
  store.addEvent({
    id: `event-${Date.now()}`,
    robotId: 'ROBOT-01',
    type: 'ROBOT_ONLINE',
    severity: 'INFO',
    message: '🟢 Robot online and ready',
    timestamp: new Date().toISOString(),
  });
  
  // Start simulation loop
  if (simulationInterval) {
    clearInterval(simulationInterval);
  }
  
  simulationInterval = window.setInterval(() => {
    const currentStore = useRobotStore.getState();
    const robot = currentStore.getRobot('ROBOT-01');
    if (!robot) return;
    
    // Update heartbeat
    currentStore.updateRobot('ROBOT-01', {
      connection: {
        ...robot.connection,
        lastHeartbeat: new Date().toISOString(),
      },
    });
    
    // Simulate battery drain
    if (!robot.battery.isCharging && robot.status !== 'CHARGING') {
      const newPercentage = Math.max(0, robot.battery.percentage - 0.01);
      currentStore.updateRobot('ROBOT-01', {
        battery: {
          ...robot.battery,
          percentage: newPercentage,
          voltage: 10 + (newPercentage / 100) * 2.8,
        },
      });
      
      // Low battery warning
      if (newPercentage <= 20 && robot.battery.percentage > 20) {
        currentStore.addEvent({
          id: `event-${Date.now()}`,
          robotId: 'ROBOT-01',
          type: 'LOW_BATTERY',
          severity: 'WARNING',
          message: '🔋 Low battery warning',
          timestamp: new Date().toISOString(),
        });
      }
    }
    
    // Simulate active mission
    if (robot.currentMission && robot.currentMission.status === 'NAVIGATING') {
      const destination = currentStore.destinations.find(d => d.id === robot.currentMission!.destination);
      if (destination) {
        const movement = simulateMovement(robot, { x: destination.x, y: destination.y });
        
        currentStore.updateRobot('ROBOT-01', {
          position: {
            ...robot.position,
            x: movement.x,
            y: movement.y,
            heading: movement.heading,
            speed: movement.speed,
            timestamp: new Date().toISOString(),
          },
          status: 'BUSY',
          motors: robot.motors.map(m => ({
            ...m,
            rpm: movement.speed > 0 ? 110 + Math.random() * 5 : 0,
            direction: movement.speed > 0 ? 'FORWARD' as const : 'STOP' as const,
          })),
        });
        
        // Check if arrived
        if (movement.arrived) {
          currentStore.updateMission(robot.currentMission.id, {
            status: 'ARRIVED',
            progress: 100,
            completedAt: new Date().toISOString(),
          });
          
          currentStore.updateRobot('ROBOT-01', {
            status: 'AVAILABLE',
            currentMission: undefined,
          });
          
          currentStore.addEvent({
            id: `event-${Date.now()}`,
            robotId: 'ROBOT-01',
            type: 'MISSION_COMPLETED',
            severity: 'INFO',
            message: `📍 Arrived at ${destination.name}`,
            timestamp: new Date().toISOString(),
          });
        } else {
          // Update mission progress
          const totalDist = Math.sqrt(
            Math.pow(destination.x - 425, 2) + Math.pow(destination.y - 318, 2)
          );
          const remainingDist = Math.sqrt(
            Math.pow(destination.x - movement.x, 2) + Math.pow(destination.y - movement.y, 2)
          );
          const progress = Math.min(99, Math.max(0, ((totalDist - remainingDist) / totalDist) * 100));
          
          currentStore.updateMission(robot.currentMission.id, {
            progress,
          });
        }
      }
    }
    
    // Increment uptime
    currentStore.updateRobot('ROBOT-01', {
      firmware: {
        ...robot.firmware,
        uptime: robot.firmware.uptime + 1,
      },
    });
    
  }, 1000);
};

// Stop demo simulation
export const stopDemoSimulation = () => {
  if (simulationInterval) {
    clearInterval(simulationInterval);
    simulationInterval = null;
  }
};

// Mock command execution
export const executeMockCommand = (robotId: string, command: string, params?: any) => {
  const store = useRobotStore.getState();
  const robot = store.getRobot(robotId);
  if (!robot) return;
  
  console.log(`[DEMO] Executing command: ${command}`, params);
  
  // Add command event
  store.addEvent({
    id: `event-${Date.now()}`,
    robotId,
    type: 'COMMAND_RECEIVED',
    severity: 'INFO',
    message: `▶️ Command: ${command}`,
    timestamp: new Date().toISOString(),
    metadata: { command, params },
  });
  
  switch (command) {
    case 'START_MISSION':
      if (params?.destination) {
        const mission: RobotMission = {
          id: `M${Date.now()}`,
          robotId,
          type: 'GO_TO_TABLE',
          source: 'MANUAL',
          destination: params.destination,
          status: 'NAVIGATING',
          progress: 0,
          createdAt: new Date().toISOString(),
          startedAt: new Date().toISOString(),
        };
        
        store.addMission(mission);
        store.updateRobot(robotId, {
          status: 'BUSY',
          currentMission: mission,
        });
        
        store.addEvent({
          id: `event-${Date.now()}`,
          robotId,
          type: 'MISSION_STARTED',
          severity: 'INFO',
          message: `🎯 Mission started to ${params.destination}`,
          timestamp: new Date().toISOString(),
        });
      }
      break;
      
    case 'STOP':
    case 'PAUSE':
      if (robot.currentMission) {
        store.updateMission(robot.currentMission.id, { status: 'PAUSED' });
      }
      store.updateRobot(robotId, {
        status: 'AVAILABLE',
        position: { ...robot.position, speed: 0 },
      });
      break;
      
    case 'RESUME':
      if (robot.currentMission) {
        store.updateMission(robot.currentMission.id, { status: 'NAVIGATING' });
        store.updateRobot(robotId, { status: 'BUSY' });
      }
      break;
      
    case 'EMERGENCY_STOP':
      store.updateRobot(robotId, {
        status: 'EMERGENCY_STOP',
        position: { ...robot.position, speed: 0 },
      });
      
      if (robot.currentMission) {
        store.updateMission(robot.currentMission.id, { status: 'CANCELLED' });
      }
      
      store.addError({
        id: `error-${Date.now()}`,
        robotId,
        errorCode: 'EMERGENCY_STOP',
        severity: 'CRITICAL',
        description: '🚨 Emergency stop activated',
        timestamp: new Date().toISOString(),
        status: 'ACTIVE',
      });
      break;
      
    case 'CLEAR_EMERGENCY':
      store.updateRobot(robotId, { status: 'AVAILABLE' });
      // Resolve all emergency errors
      const errors = store.getErrorsByRobot(robotId);
      errors.forEach(error => {
        if (error.errorCode === 'EMERGENCY_STOP') {
          store.updateError(error.id, {
            status: 'RESOLVED',
            resolvedAt: new Date().toISOString(),
          });
        }
      });
      break;
      
    case 'RETURN_HOME':
    case 'GO_TO_CHARGER':
      const chargingDest = store.destinations.find(d => d.type === 'CHARGING');
      if (chargingDest) {
        const mission: RobotMission = {
          id: `M${Date.now()}`,
          robotId,
          type: 'GO_TO_CHARGER',
          source: 'MANUAL',
          destination: chargingDest.id,
          status: 'NAVIGATING',
          progress: 0,
          createdAt: new Date().toISOString(),
          startedAt: new Date().toISOString(),
        };
        
        store.addMission(mission);
        store.updateRobot(robotId, {
          status: 'BUSY',
          currentMission: mission,
        });
      }
      break;
  }
};
