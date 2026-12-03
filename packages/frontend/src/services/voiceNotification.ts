/**
 * 🔥🔥🔥 ULTRA AGGRESSIVE VOICE NOTIFICATION SERVICE
 * FORCES voice to play AUTOMATICALLY without user interaction
 * Uses multiple aggressive techniques to bypass browser restrictions
 */

interface VoiceNotificationManager {
  utterance: SpeechSynthesisUtterance | null;
  interval: NodeJS.Timeout | null;
  isPlaying: boolean;
  isSpeaking: boolean;
  retryCount: number;
}

const managers: Map<string, VoiceNotificationManager> = new Map();
let isAudioUnlocked = false;
let audioContext: AudioContext | null = null;
let autoUnlockAttempted = false;

/**
 * 🔥🔥🔥 FORCE UNLOCK AUDIO - MAXIMUM AGGRESSION
 * Auto-unlocks without user interaction using aggressive techniques
 */
const forceUnlockAudio = (): void => {
  if (isAudioUnlocked) return;
  
  try {
    // Create AudioContext immediately
    if (!audioContext) {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      console.log('[VOICE] 🔥 AudioContext created:', audioContext.state);
    }
    
    // Resume if suspended
    if (audioContext.state === 'suspended') {
      audioContext.resume().then(() => {
        console.log('[VOICE] ✅ AudioContext RESUMED');
        isAudioUnlocked = true;
      }).catch(err => {
        console.error('[VOICE] Resume failed:', err);
      });
    } else if (audioContext.state === 'running') {
      isAudioUnlocked = true;
      console.log('[VOICE] ✅ AudioContext already running');
    }
    
    // Play silent sound to unlock
    try {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      gainNode.gain.value = 0.001;
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.start(0);
      oscillator.stop(audioContext.currentTime + 0.001);
      console.log('[VOICE] 🔓 Silent unlock played');
    } catch (e) {
      console.error('[VOICE] Silent unlock failed:', e);
    }
  } catch (err) {
    console.error('[VOICE] ❌ Audio unlock error:', err);
  }
};

/**
 * 🔥🔥🔥 AUTO UNLOCK ON ANY INTERACTION
 * Listens to EVERY possible user action
 */
const setupAutoUnlock = (): void => {
  if (autoUnlockAttempted) return;
  autoUnlockAttempted = true;
  
  const events = [
    'click', 'touchstart', 'touchend', 'touchmove',
    'mousedown', 'mouseup', 'mousemove', 'mouseover',
    'keydown', 'keyup', 'keypress',
    'scroll', 'wheel', 'focus', 'blur'
  ];
  
  const unlockHandler = (e: Event) => {
    console.log('[VOICE] 🔥 AUTO-UNLOCK triggered by:', e.type);
    forceUnlockAudio();
    
    // Load voices
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  };
  
  // Attach to ALL events with passive listeners
  events.forEach(event => {
    document.addEventListener(event, unlockHandler, { once: true, passive: true, capture: true });
  });
  
  // Also listen on window
  events.forEach(event => {
    window.addEventListener(event, unlockHandler, { once: true, passive: true, capture: true });
  });
  
  // Visibility change
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      forceUnlockAudio();
    }
  }, { passive: true });
  
  console.log('[VOICE] 🔥 Auto-unlock listeners attached to', events.length * 2, 'events');
};

/**
 * 🔥🔥🔥 ULTRA AGGRESSIVE: Play voice notification
 * FORCES voice to play with maximum retries and fallbacks
 * @param id - Unique notification ID
 * @param text - Text to speak (e.g., "Order ready from Kitchen 1")
 * @param intervalMs - Repeat interval AFTER full speech ends (default: 5000ms)
 */
export const playVoiceNotification = (id: string, text: string, intervalMs: number = 5000): void => {
  console.log('[VOICE] 🔥🔥🔥 ULTRA AGGRESSIVE START:', id, text);
  
  // FORCE unlock audio first
  forceUnlockAudio();
  
  // Stop existing notification with same ID
  stopVoiceNotification(id);
  
  const manager: VoiceNotificationManager = {
    utterance: null,
    interval: null,
    isPlaying: true,
    isSpeaking: false,
    retryCount: 0,
  };
  
  managers.set(id, manager);
  
  const speakMessage = () => {
    if (!manager.isPlaying) return;
    if (manager.isSpeaking) {
      console.log('[VOICE] ⏳ Still speaking, skipping...');
      return;
    }
    
    try {
      // FORCE unlock before every speech attempt
      forceUnlockAudio();
      
      // Cancel any existing speech
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
        console.log('[VOICE] 🔥 Cancelled previous speech');
      }
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.volume = 1.0; // MAXIMUM volume
      utterance.rate = 0.95; // Clear and steady
      utterance.pitch = 1.0;
      utterance.lang = 'en-US';
      
      utterance.onstart = () => {
        console.log('[VOICE] ✅ STARTED:', text);
        manager.isSpeaking = true;
        manager.retryCount = 0; // Reset on success
      };
      
      utterance.onend = () => {
        console.log('[VOICE] ✅ FINISHED:', text);
        manager.isSpeaking = false;
      };
      
      utterance.onerror = (event) => {
        console.error('[VOICE] ❌ ERROR:', event.error);
        manager.isSpeaking = false;
        
        // AGGRESSIVE RETRY on error
        if (manager.retryCount < 5 && manager.isPlaying) {
          manager.retryCount++;
          console.log(`[VOICE] 🔄 RETRY ${manager.retryCount}/5 in 1s...`);
          setTimeout(() => {
            if (manager.isPlaying) {
              forceUnlockAudio();
              speakMessage();
            }
          }, 1000);
        }
      };
      
      manager.utterance = utterance;
      
      // 🔥🔥🔥 MULTIPLE PLAY ATTEMPTS FOR MAXIMUM AGGRESSION
      window.speechSynthesis.speak(utterance);
      console.log('[VOICE] 🔥 Speech queued');
      
      // Retry if paused (iOS/Safari fix)
      setTimeout(() => {
        if (window.speechSynthesis.paused) {
          console.log('[VOICE] 🔥 Speech paused, resuming...');
          window.speechSynthesis.resume();
        }
      }, 100);
      
      // Double-check if speaking started (Android fix)
      setTimeout(() => {
        if (!window.speechSynthesis.speaking && manager.isPlaying && !manager.isSpeaking) {
          console.log('[VOICE] 🔥 Speech not started, retrying...');
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(utterance);
        }
      }, 500);
      
      // Triple retry for stubborn browsers
      setTimeout(() => {
        if (!manager.isSpeaking && manager.isPlaying && manager.retryCount < 3) {
          console.log('[VOICE] 🔥🔥 FORCE RETRY - Speech failed to start');
          manager.retryCount++;
          forceUnlockAudio();
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(utterance);
        }
      }, 1000);
      
    } catch (err) {
      console.error('[VOICE] ❌ CRITICAL ERROR:', err);
      manager.isSpeaking = false;
      
      // Emergency retry
      if (manager.retryCount < 3) {
        manager.retryCount++;
        setTimeout(() => speakMessage(), 2000);
      }
    }
  };
  
  // Play immediately
  speakMessage();
  
  // Set up aggressive repeat interval
  manager.interval = setInterval(() => {
    if (manager.isPlaying) {
      console.log('[VOICE] 🔄 Interval repeat triggered');
      speakMessage();
    }
  }, intervalMs);
  
  console.log('[VOICE] ✅ Voice notification system started');
};

/**
 * Stop voice notification
 */
export const stopVoiceNotification = (id: string): void => {
  const manager = managers.get(id);
  
  if (manager) {
    console.log('[VOICE] 🛑 STOPPING:', id);
    
    manager.isPlaying = false;
    manager.isSpeaking = false;
    
    // Clear interval
    if (manager.interval) {
      clearInterval(manager.interval);
      manager.interval = null;
    }
    
    // Stop speech
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    
    managers.delete(id);
  }
};

/**
 * Stop ALL voice notifications
 */
export const stopAllVoiceNotifications = (): void => {
  console.log('[VOICE] 🛑 STOPPING ALL');
  
  managers.forEach((_, id) => {
    stopVoiceNotification(id);
  });
  
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
  
  managers.clear();
};

/**
 * Check if voice is playing
 */
export const isVoicePlaying = (id: string): boolean => {
  const manager = managers.get(id);
  return manager?.isPlaying ?? false;
};

/**
 * 🔥🔥🔥 ULTRA AGGRESSIVE INITIALIZATION
 * Auto-unlocks audio WITHOUT user interaction
 */
export const initVoiceSystem = (): void => {
  console.log('[VOICE] 🔥🔥🔥 ULTRA AGGRESSIVE AUTO-INIT');
  
  // Setup auto-unlock handlers
  setupAutoUnlock();
  
  // Try to unlock immediately on page load
  setTimeout(() => {
    console.log('[VOICE] 🔥 Immediate auto-unlock attempt');
    forceUnlockAudio();
  }, 100);
  
  // Retry unlock after short delays
  [300, 500, 1000, 2000].forEach(delay => {
    setTimeout(() => {
      if (!isAudioUnlocked) {
        console.log(`[VOICE] 🔥 Retry unlock at ${delay}ms`);
        forceUnlockAudio();
      }
    }, delay);
  });
  
  // Preload voices
  if ('speechSynthesis' in window) {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      console.log('[VOICE] 📢 Loaded', voices.length, 'voices');
      
      const englishVoices = voices.filter(v => v.lang.startsWith('en'));
      if (englishVoices.length > 0) {
        console.log('[VOICE] 🇺🇸 Default English:', englishVoices[0].name);
      }
    };
    
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    
    // Force trigger voice loading
    setTimeout(() => {
      window.speechSynthesis.getVoices();
    }, 200);
  }
  
  console.log('[VOICE] ✅ AUTO-INIT COMPLETE');
};

// 🔥🔥🔥 AUTO-INITIALIZE IMMEDIATELY ON MODULE LOAD
if (typeof window !== 'undefined') {
  // Run as soon as script loads
  initVoiceSystem();
  
  // Also run on DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVoiceSystem);
  }
  
  // And on window load as backup
  window.addEventListener('load', initVoiceSystem);
}
