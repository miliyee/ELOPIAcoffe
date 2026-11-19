/**
 * Sound Notification Service
 * Reliable cross-device audio notifications for table calls and orders
 */

// Bell sound as base64 data URI (works offline, no network needed)
const BELL_SOUND = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSyH0PPUhzYIF2Sz7OihUBELTKXh8bllHAU2jdXxy3ksBSh9y/HajDwKFF+46+yoVRQLSKDh8r5tIQUshdDz1Yc2CBlltO3qoVARDUyn4PG5Zh0GNo3V8ct5LAUpfsvx2ow9ChRfuOvtqVYUC0ig4fK+bSIFLIXQ89WHNggZZLTt6qFQEQ1Mp+DxuWYdBjaN1fHLeSw=';

interface SoundManager {
  audio: HTMLAudioElement | null;
  interval: NodeJS.Timeout | null;
  isPlaying: boolean;
}

const managers: Map<string, SoundManager> = new Map();

/**
 * Initialize audio element for a specific notification type
 */
const initAudio = (type: string): HTMLAudioElement => {
  const audio = new Audio(BELL_SOUND);
  audio.volume = 1.0; // Maximum volume
  audio.preload = 'auto';
  
  // Handle autoplay restrictions
  audio.addEventListener('canplaythrough', () => {
    console.log(`[SOUND] ${type} audio ready`);
  });
  
  return audio;
};

/**
 * Play notification sound repeatedly
 * @param type - Notification type (table-call, order-ready, etc.)
 * @param intervalMs - Repeat interval in milliseconds (default: 3000ms)
 */
export const playNotificationSound = (type: string, intervalMs: number = 3000): void => {
  console.log(`[SOUND] Starting notification sound: ${type}`);
  
  // Stop existing sound for this type
  stopNotificationSound(type);
  
  // Create new audio element
  const audio = initAudio(type);
  
  const manager: SoundManager = {
    audio,
    interval: null,
    isPlaying: true,
  };
  
  // Play immediately
  const playSound = () => {
    if (audio && manager.isPlaying) {
      audio.currentTime = 0; // Reset to start
      audio.play().catch(err => {
        console.error(`[SOUND] Play failed for ${type}:`, err);
        // Try to re-enable on user interaction
        document.addEventListener('click', () => {
          audio.play().catch(() => {});
        }, { once: true });
      });
    }
  };
  
  // Play first sound
  playSound();
  
  // Set up repeat interval
  manager.interval = setInterval(playSound, intervalMs);
  
  // Store manager
  managers.set(type, manager);
  
  console.log(`[SOUND] ${type} notification started (interval: ${intervalMs}ms)`);
};

/**
 * Stop notification sound for a specific type
 */
export const stopNotificationSound = (type: string): void => {
  const manager = managers.get(type);
  
  if (manager) {
    console.log(`[SOUND] Stopping notification sound: ${type}`);
    
    // Clear interval
    if (manager.interval) {
      clearInterval(manager.interval);
      manager.interval = null;
    }
    
    // Stop and cleanup audio
    if (manager.audio) {
      manager.audio.pause();
      manager.audio.currentTime = 0;
      manager.audio = null;
    }
    
    manager.isPlaying = false;
    managers.delete(type);
  }
};

/**
 * Stop all notification sounds
 */
export const stopAllNotificationSounds = (): void => {
  console.log('[SOUND] Stopping all notification sounds');
  
  managers.forEach((_, type) => {
    stopNotificationSound(type);
  });
  
  managers.clear();
};

/**
 * Play a single beep (no repeat)
 */
export const playBeep = (): void => {
  const audio = new Audio(BELL_SOUND);
  audio.volume = 1.0;
  audio.play().catch(err => {
    console.error('[SOUND] Beep failed:', err);
  });
};

/**
 * Check if sound is currently playing for a type
 */
export const isSoundPlaying = (type: string): boolean => {
  const manager = managers.get(type);
  return manager?.isPlaying ?? false;
};

/**
 * Initialize sound system (enable audio on first user interaction)
 */
export const initSoundSystem = (): void => {
  const enableAudio = () => {
    // Play silent audio to enable sound on iOS/Android
    const silence = new Audio(BELL_SOUND);
    silence.volume = 0;
    silence.play().then(() => {
      console.log('[SOUND] Audio system initialized');
      document.removeEventListener('click', enableAudio);
      document.removeEventListener('touchstart', enableAudio);
    }).catch(() => {
      // Will try again on next interaction
    });
  };
  
  // Enable on first user interaction
  document.addEventListener('click', enableAudio, { once: true });
  document.addEventListener('touchstart', enableAudio, { once: true });
};
