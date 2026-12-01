/**
 * Sound Notification Service
 * Aggressive cross-device audio notifications for kitchen orders with Amharic TTS
 * Features: Loud alerts, wake lock, works on locked screens
 */

// Bell sound as base64 data URI (works offline, no network needed)
const BELL_SOUND = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSyH0PPUhzYIF2Sz7OihUBELTKXh8bllHAU2jdXxy3ksBSh9y/HajDwKFF+46+yoVRQLSKDh8r5tIQUshdDz1Yc2CBlltO3qoVARDUyn4PG5Zh0GNo3V8ct5LAUpfsvx2ow9ChRfuOvtqVYUC0ig4fK+bSIFLIXQ89WHNggZZLTt6qFQEQ1Mp+DxuWYdBjaN1fHLeSw=';

interface SoundManager {
  audio: HTMLAudioElement | null;
  speechAudio: HTMLAudioElement | null;
  interval: NodeJS.Timeout | null;
  isPlaying: boolean;
  wakeLock: any | null;
}

const managers: Map<string, SoundManager> = new Map();

/**
 * Request wake lock to keep screen active and allow audio on locked screen
 */
const requestWakeLock = async (): Promise<any | null> => {
  try {
    if ('wakeLock' in navigator) {
      const wakeLock = await (navigator as any).wakeLock.request('screen');
      console.log('[SOUND] Wake lock acquired');
      return wakeLock;
    }
  } catch (err) {
    console.warn('[SOUND] Wake lock not supported or failed:', err);
  }
  return null;
};

/**
 * Release wake lock
 */
const releaseWakeLock = async (wakeLock: any | null): Promise<void> => {
  if (wakeLock) {
    try {
      await wakeLock.release();
      console.log('[SOUND] Wake lock released');
    } catch (err) {
      console.warn('[SOUND] Wake lock release failed:', err);
    }
  }
};

/**
 * Generate Amharic speech using Google Translate TTS API
 * Text: "አዲስ ትእዛዝ መጣል" (New order arrived)
 */
const generateAmharicSpeech = (): Promise<HTMLAudioElement> => {
  return new Promise((resolve, reject) => {
    // Google Translate TTS URL for Amharic female voice
    // Text: አዲስ ትእዛዝ መጣል (Addis ti'izaz metal - New order arrived)
    const text = encodeURIComponent('አዲስ ትእዛዝ መጣል');
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=am&client=tw-ob&q=${text}`;
    
    const audio = new Audio(ttsUrl);
    audio.volume = 1.0;
    audio.crossOrigin = 'anonymous';
    audio.preload = 'auto';
    
    audio.addEventListener('canplaythrough', () => {
      console.log('[SOUND] Amharic TTS audio ready');
      resolve(audio);
    }, { once: true });
    
    audio.addEventListener('error', (err) => {
      console.error('[SOUND] Amharic TTS failed:', err);
      reject(err);
    }, { once: true });
    
    // Trigger loading
    audio.load();
  });
};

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
 * 🔥 AGGRESSIVE KITCHEN ORDER NOTIFICATION with Amharic TTS
 * Plays: 3 aggressive beeps + Amharic speech "አዲስ ትእዛዝ መጣል"
 * Features: Maximum volume, wake lock, works on locked screen
 */
export const playKitchenOrderSound = async (): Promise<void> => {
  console.log('[SOUND] 🔥 AGGRESSIVE KITCHEN ORDER ALERT STARTING');
  
  try {
    // Request wake lock to keep device active
    const wakeLock = await requestWakeLock();
    
    // Generate Amharic speech
    let speechAudio: HTMLAudioElement | null = null;
    try {
      speechAudio = await generateAmharicSpeech();
    } catch (err) {
      console.warn('[SOUND] Amharic TTS generation failed, will use bells only');
    }
    
    // Create bell audio
    const bellAudio = new Audio(BELL_SOUND);
    bellAudio.volume = 1.0;
    
    // Play aggressive sequence: BEEP - BEEP - BEEP - SPEECH - BEEP - BEEP - BEEP
    const playSequence = async () => {
      try {
        // Triple aggressive beep
        for (let i = 0; i < 3; i++) {
          bellAudio.currentTime = 0;
          await bellAudio.play();
          await new Promise(resolve => setTimeout(resolve, 400)); // Fast interval
        }
        
        // Wait 300ms
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Play Amharic speech if available
        if (speechAudio) {
          console.log('[SOUND] 🗣️ Playing Amharic: አዲስ ትእዛዝ መጣል');
          await speechAudio.play();
          // Wait for speech to complete
          await new Promise(resolve => {
            speechAudio!.addEventListener('ended', () => resolve(null), { once: true });
          });
        }
        
        // Wait 300ms
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Triple aggressive beep again
        for (let i = 0; i < 3; i++) {
          bellAudio.currentTime = 0;
          await bellAudio.play();
          await new Promise(resolve => setTimeout(resolve, 400));
        }
        
        console.log('[SOUND] ✅ Kitchen order alert sequence completed');
        
      } catch (err) {
        console.error('[SOUND] ❌ Sequence playback error:', err);
      } finally {
        // Release wake lock after sequence
        if (wakeLock) {
          setTimeout(() => releaseWakeLock(wakeLock), 1000);
        }
      }
    };
    
    // Start the sequence
    await playSequence();
    
  } catch (err) {
    console.error('[SOUND] Kitchen order sound failed:', err);
  }
};

/**
 * 🔥 REPEATING AGGRESSIVE KITCHEN ORDER NOTIFICATION
 * Plays the full sequence repeatedly until stopped
 */
export const startKitchenOrderAlert = async (): Promise<void> => {
  const type = 'kitchen-order';
  console.log('[SOUND] 🔥 STARTING REPEATING KITCHEN ALERT');
  
  // Stop existing alert
  stopNotificationSound(type);
  
  // Request persistent wake lock
  const wakeLock = await requestWakeLock();
  
  // Generate Amharic speech once
  let speechAudio: HTMLAudioElement | null = null;
  try {
    speechAudio = await generateAmharicSpeech();
  } catch (err) {
    console.warn('[SOUND] Amharic TTS not available');
  }
  
  const bellAudio = new Audio(BELL_SOUND);
  bellAudio.volume = 1.0;
  
  const manager: SoundManager = {
    audio: bellAudio,
    speechAudio,
    interval: null,
    isPlaying: true,
    wakeLock,
  };
  
  // Play full sequence
  const playFullSequence = async () => {
    if (!manager.isPlaying) return;
    
    try {
      // Triple beep
      for (let i = 0; i < 3; i++) {
        if (!manager.isPlaying) return;
        bellAudio.currentTime = 0;
        await bellAudio.play().catch(() => {});
        await new Promise(resolve => setTimeout(resolve, 400));
      }
      
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Amharic speech
      if (speechAudio && manager.isPlaying) {
        const newSpeech = speechAudio.cloneNode(true) as HTMLAudioElement;
        newSpeech.volume = 1.0;
        await newSpeech.play().catch(() => {});
        await new Promise(resolve => {
          newSpeech.addEventListener('ended', () => resolve(null), { once: true });
          setTimeout(() => resolve(null), 3000); // Fallback timeout
        });
      }
      
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Triple beep again
      for (let i = 0; i < 3; i++) {
        if (!manager.isPlaying) return;
        bellAudio.currentTime = 0;
        await bellAudio.play().catch(() => {});
        await new Promise(resolve => setTimeout(resolve, 400));
      }
      
    } catch (err) {
      console.error('[SOUND] Sequence error:', err);
    }
  };
  
  // Play immediately
  playFullSequence();
  
  // Repeat every 8 seconds (aggressive interval)
  manager.interval = setInterval(() => {
    playFullSequence();
  }, 8000);
  
  managers.set(type, manager);
  
  console.log('[SOUND] 🔥 Repeating kitchen alert active');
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
    
    // Set flag first
    manager.isPlaying = false;
    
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
    
    // Stop speech audio
    if (manager.speechAudio) {
      manager.speechAudio.pause();
      manager.speechAudio.currentTime = 0;
      manager.speechAudio = null;
    }
    
    // Release wake lock
    if (manager.wakeLock) {
      releaseWakeLock(manager.wakeLock);
      manager.wakeLock = null;
    }
    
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
