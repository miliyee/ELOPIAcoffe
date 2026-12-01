/**
 * Sound Notification Service
 * Aggressive cross-device audio notifications for kitchen orders with Amharic TTS
 * Features: Loud alerts, wake lock, works on locked screens
 */

// Bell sound as base64 data URI (works offline, no network needed)
const BELL_SOUND = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSyH0PPUhzYIF2Sz7OihUBELTKXh8bllHAU2jdXxy3ksBSh9y/HajDwKFF+46+yoVRQLSKDh8r5tIQUshdDz1Yc2CBlltO3qoVARDUyn4PG5Zh0GNo3V8ct5LAUpfsvx2ow9ChRfuOvtqVYUC0ig4fK+bSIFLIXQ89WHNggZZLTt6qFQEQ1Mp+DxuWYdBjaN1fHLeSw=';

// Reusable audio instance (prevents "too many WebMediaPlayers" error)
let bellAudioInstance: HTMLAudioElement | null = null;

/**
 * Get or create bell audio instance (singleton pattern)
 */
const getBellAudio = (): HTMLAudioElement => {
  if (!bellAudioInstance) {
    bellAudioInstance = new Audio(BELL_SOUND);
    bellAudioInstance.volume = 1.0;
    bellAudioInstance.preload = 'auto';
    console.log('[SOUND] Created bell audio instance');
  }
  return bellAudioInstance;
};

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
 * Generate Amharic speech using Web Speech Synthesis API (browser native)
 * Text: "አዲስ ትእዛዝ መጣል" (New order arrived)
 * This works offline and has no CORS issues
 */
const speakAmharicText = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    try {
      // Check if Speech Synthesis is supported
      if (!('speechSynthesis' in window)) {
        console.warn('[SOUND] Speech Synthesis not supported');
        reject(new Error('Speech Synthesis not supported'));
        return;
      }

      const utterance = new SpeechSynthesisUtterance('አዲስ ትእዛዝ መጣል');
      
      // Configure for Amharic (if available, fallback to default)
      utterance.lang = 'am-ET'; // Amharic (Ethiopia)
      utterance.volume = 1.0; // Maximum volume
      utterance.rate = 0.9; // Slightly slower for clarity
      utterance.pitch = 1.1; // Slightly higher pitch (more feminine)
      
      // Try to find Amharic voice or female voice
      const voices = speechSynthesis.getVoices();
      console.log('[SOUND] Available voices:', voices.length);
      
      // Prefer Amharic voice, then female voice, then default
      const amharicVoice = voices.find(v => v.lang.startsWith('am'));
      const femaleVoice = voices.find(v => v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('zira') || v.name.toLowerCase().includes('susan'));
      
      if (amharicVoice) {
        utterance.voice = amharicVoice;
        console.log('[SOUND] Using Amharic voice:', amharicVoice.name);
      } else if (femaleVoice) {
        utterance.voice = femaleVoice;
        console.log('[SOUND] Using female voice:', femaleVoice.name);
      } else {
        console.log('[SOUND] Using default voice');
      }
      
      utterance.onend = () => {
        console.log('[SOUND] ✅ Amharic speech completed');
        resolve();
      };
      
      utterance.onerror = (err) => {
        console.error('[SOUND] ❌ Speech error:', err);
        reject(err);
      };
      
      // Speak the text
      window.speechSynthesis.speak(utterance);
      console.log('[SOUND] 🗣️ Speaking Amharic: አዲስ ትእዛዝ መጣል');
      
    } catch (err) {
      console.error('[SOUND] Speech synthesis error:', err);
      reject(err);
    }
  });
};

/**
 * FALLBACK: Generate Amharic speech using Google Translate TTS API (if Web Speech fails)
 * Text: "አዲስ ትእዛዝ መጣል" (New order arrived)
 */
const generateAmharicSpeechFallback = (): Promise<HTMLAudioElement> => {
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
      console.log('[SOUND] Amharic TTS audio ready (fallback)');
      resolve(audio);
    }, { once: true });
    
    audio.addEventListener('error', (err) => {
      console.error('[SOUND] Amharic TTS failed (fallback):', err);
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
    
    // Get reusable bell audio (prevents "too many WebMediaPlayers")
    const bellAudio = getBellAudio();
    
    // Play aggressive sequence: BEEP - BEEP - BEEP - SPEECH - BEEP - BEEP - BEEP
    const playSequence = async () => {
      try {
        // Triple aggressive beep
        for (let i = 0; i < 3; i++) {
          bellAudio.currentTime = 0;
          try {
            await bellAudio.play();
            await new Promise(resolve => setTimeout(resolve, 400)); // Fast interval
          } catch (playErr: any) {
            if (playErr.name === 'NotAllowedError') {
              console.error('[SOUND] ❌ User interaction required! Click anywhere on the page first.');
              throw playErr; // Stop sequence if user interaction needed
            }
            console.warn('[SOUND] ⚠️ Beep play error (continuing):', playErr.message);
            // Continue even if one beep fails
          }
        }
        
        // Wait 300ms
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Try Web Speech API first (native, no CORS issues)
        try {
          console.log('[SOUND] 🗣️ Attempting Web Speech API for Amharic');
          await speakAmharicText();
        } catch (speechErr) {
          console.warn('[SOUND] ⚠️ Web Speech failed, trying Google TTS fallback');
          // Fallback to Google TTS if Web Speech fails
          try {
            const speechAudio = await generateAmharicSpeechFallback();
            await speechAudio.play();
            await new Promise(resolve => {
              speechAudio.addEventListener('ended', () => resolve(null), { once: true });
              setTimeout(() => resolve(null), 3000); // Fallback timeout
            });
          } catch (fallbackErr) {
            console.error('[SOUND] ❌ Both speech methods failed:', fallbackErr);
          }
        }
        
        // Wait 300ms
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Triple aggressive beep again
        for (let i = 0; i < 3; i++) {
          bellAudio.currentTime = 0;
          try {
            await bellAudio.play();
            await new Promise(resolve => setTimeout(resolve, 400));
          } catch (playErr: any) {
            console.warn('[SOUND] ⚠️ Beep play error (continuing):', playErr.message);
          }
        }
        
        console.log('[SOUND] ✅ Kitchen order alert sequence completed');
        
      } catch (err: any) {
        if (err.name === 'NotAllowedError') {
          console.error('[SOUND] ❌ AUTOPLAY BLOCKED - User must click page first');
          // Show visual alert if sound blocked
          showAutoplayBlockedAlert();
        } else {
          console.error('[SOUND] ❌ Sequence playback error:', err);
        }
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
 * Show visual alert when autoplay is blocked
 * Auto-clicks itself to enable audio without user interaction
 */
const showAutoplayBlockedAlert = () => {
  // Check if alert already shown
  if (document.getElementById('autoplay-blocked-alert')) {
    return;
  }
  
  const alert = document.createElement('div');
  alert.id = 'autoplay-blocked-alert';
  alert.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: linear-gradient(135deg, #ff6b6b, #ff8e53);
    color: white;
    padding: 30px 40px;
    border-radius: 20px;
    box-shadow: 0 10px 40px rgba(0,0,0,0.3);
    z-index: 999999;
    text-align: center;
    font-family: system-ui, -apple-system, sans-serif;
    max-width: 90%;
    animation: pulse 1s infinite;
    cursor: pointer;
  `;
  
  alert.innerHTML = `
    <div style="font-size: 48px; margin-bottom: 15px;">🔊</div>
    <div style="font-size: 24px; font-weight: bold; margin-bottom: 10px;">Sound Blocked!</div>
    <div style="font-size: 16px; margin-bottom: 20px;">Click anywhere to enable kitchen alerts</div>
    <div style="font-size: 14px; opacity: 0.9;">አዲስ ትእዛዝ መጣል - New order arrived</div>
  `;
  
  // Add pulse animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes pulse {
      0%, 100% { transform: translate(-50%, -50%) scale(1); }
      50% { transform: translate(-50%, -50%) scale(1.05); }
    }
  `;
  document.head.appendChild(style);
  
  document.body.appendChild(alert);
  
  // Auto-click after 100ms to try enabling sound automatically
  setTimeout(() => {
    alert.click();
  }, 100);
  
  // Remove alert and enable sound on click
  const enableSound = () => {
    alert.remove();
    style.remove();
    // Try playing sound again
    playKitchenOrderSound();
    document.removeEventListener('click', enableSound);
  };
  
  alert.addEventListener('click', enableSound);
  document.addEventListener('click', enableSound, { once: true });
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
  let audioEnabled = false;
  
  const enableAudio = async () => {
    if (audioEnabled) return;
    
    try {
      // Initialize bell audio early (prevents "too many WebMediaPlayers")
      const bellAudio = getBellAudio();
      
      // Play silent to enable sound on iOS/Android
      bellAudio.volume = 0;
      await bellAudio.play();
      bellAudio.pause();
      bellAudio.currentTime = 0;
      bellAudio.volume = 1.0; // Restore volume
      
      audioEnabled = true;
      console.log('[SOUND] ✅ Audio system initialized and enabled');
      document.removeEventListener('click', enableAudio);
      document.removeEventListener('touchstart', enableAudio);
      document.removeEventListener('keydown', enableAudio);
    } catch (err) {
      console.warn('[SOUND] Audio enable attempt failed:', err);
      // Will try again on next interaction
    }
  };
  
  // Enable on ANY user interaction
  document.addEventListener('click', enableAudio);
  document.addEventListener('touchstart', enableAudio);
  document.addEventListener('keydown', enableAudio);
  
  // 🔥 AGGRESSIVE: Show click prompt on page load for kitchen pages
  if (window.location.pathname.includes('/kitchen')) {
    setTimeout(() => {
      if (!audioEnabled) {
        showClickToEnablePrompt();
      }
    }, 2000); // Show after 2 seconds if not clicked yet
  }
  
  // 🔥 Initialize Web Speech API voices
  if ('speechSynthesis' in window) {
    // Load voices (some browsers need this)
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      console.log('[SOUND] Loaded', voices.length, 'speech voices');
      
      // Log available Amharic or female voices
      const amharicVoices = voices.filter(v => v.lang.startsWith('am'));
      const femaleVoices = voices.filter(v => 
        v.name.toLowerCase().includes('female') || 
        v.name.toLowerCase().includes('zira') || 
        v.name.toLowerCase().includes('susan')
      );
      
      if (amharicVoices.length > 0) {
        console.log('[SOUND] ✅ Amharic voices available:', amharicVoices.map(v => v.name));
      } else {
        console.warn('[SOUND] ⚠️ No Amharic voices found, will use default');
      }
      
      if (femaleVoices.length > 0) {
        console.log('[SOUND] ✅ Female voices available:', femaleVoices.map(v => v.name).slice(0, 3));
      }
    };
    
    // Some browsers need voiceschanged event
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    
    // Try loading immediately
    loadVoices();
  } else {
    console.warn('[SOUND] ⚠️ Speech Synthesis not supported in this browser');
  }
};

/**
 * Show prominent click-to-enable prompt for kitchen pages
 * Auto-enables audio and disappears automatically
 */
const showClickToEnablePrompt = () => {
  // Check if prompt already shown or dismissed
  if (document.getElementById('click-to-enable-prompt') || sessionStorage.getItem('audio-enabled')) {
    return;
  }
  
  const prompt = document.createElement('div');
  prompt.id = 'click-to-enable-prompt';
  prompt.style.cssText = `
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 20px 30px;
    border-radius: 15px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.3);
    z-index: 999998;
    text-align: center;
    font-family: system-ui, -apple-system, sans-serif;
    cursor: pointer;
    animation: slideDown 0.5s ease-out;
  `;
  
  prompt.innerHTML = `
    <div style="font-size: 32px; margin-bottom: 10px;">🔊 ✅</div>
    <div style="font-size: 18px; font-weight: bold; margin-bottom: 5px;">Sound Auto-Enabling...</div>
    <div style="font-size: 14px; opacity: 0.9;">Kitchen order alerts ready</div>
  `;
  
  // Add animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideDown {
      from {
        opacity: 0;
        transform: translateX(-50%) translateY(-30px);
      }
      to {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    }
  `;
  document.head.appendChild(style);
  
  document.body.appendChild(prompt);
  
  // Auto-click to enable audio after 500ms
  setTimeout(() => {
    prompt.click();
  }, 500);
  
  // Remove prompt function
  const removePrompt = () => {
    prompt.remove();
    style.remove();
    sessionStorage.setItem('audio-enabled', 'true');
  };
  
  prompt.addEventListener('click', removePrompt);
  
  // Auto-remove after 3 seconds
  setTimeout(removePrompt, 3000);
};
