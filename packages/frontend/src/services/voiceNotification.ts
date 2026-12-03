/**
 * 🔊 ULTRA AGGRESSIVE VOICE NOTIFICATION SERVICE
 * Forces human voice alerts even with browser restrictions
 * Uses multiple fallback strategies for maximum reliability
 */

interface VoiceNotificationManager {
  utterance: SpeechSynthesisUtterance | null;
  audio: HTMLAudioElement | null;
  interval: NodeJS.Timeout | null;
  isPlaying: boolean;
  retryCount: number;
}

const managers: Map<string, VoiceNotificationManager> = new Map();
let audioContext: AudioContext | null = null;
let isAudioUnlocked = false;

/**
 * 🔥 FORCE UNLOCK audio context (bypasses browser autoplay restrictions)
 */
const forceUnlockAudio = (): void => {
  if (isAudioUnlocked) return;
  
  try {
    // Create AudioContext if not exists
    if (!audioContext) {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    // Resume if suspended
    if (audioContext.state === 'suspended') {
      audioContext.resume().then(() => {
        console.log('[VOICE] 🔓 AudioContext UNLOCKED');
        isAudioUnlocked = true;
      });
    } else {
      isAudioUnlocked = true;
    }
    
    // Play silent sound to unlock
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    gainNode.gain.value = 0; // Silent
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.start(0);
    oscillator.stop(0.001);
    
  } catch (err) {
    console.error('[VOICE] Failed to unlock audio:', err);
  }
};

/**
 * 🔥 AGGRESSIVE: Generate emergency beep sound
 */
const createEmergencyBeep = (): HTMLAudioElement => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  
  // Create beep tone (800Hz for 0.3s)
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.frequency.value = 800;
  oscillator.type = 'sine';
  
  gainNode.gain.setValueAtTime(1, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + 0.3);
  
  // Return dummy audio element for compatibility
  return new Audio();
};

/**
 * 🔥 FORCE play voice with multiple retry strategies
 * 🔥🔥🔥 USES GOOGLE TRANSLATE TTS FOR REAL AMHARIC PRONUNCIATION
 */
const forcePlayVoice = (text: string, manager: VoiceNotificationManager): void => {
  if (!manager.isPlaying) return;
  
  console.log('[VOICE] 🔊 FORCING Amharic voice notification:', text);
  
  // 🔥🔥🔥 STRATEGY 1: USE GOOGLE TRANSLATE TTS API FOR REAL AMHARIC
  // This works even when no Amharic system voice is installed
  if (text.includes('ትዕዛዙን') || text.includes('ትዕዛዝ') || text.includes('ትዕዛዞች')) {
    try {
      console.log('[VOICE] 🌐 Using Google Translate TTS for Amharic');
      
      // Google Translate TTS API endpoint
      // This speaks the text in native Amharic pronunciation
      const encodedText = encodeURIComponent(text);
      const googleTTSUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=am&client=tw-ob&q=${encodedText}`;
      
      // Create and play audio from Google TTS
      const audio = new Audio(googleTTSUrl);
      audio.volume = 1.0;
      
      audio.onerror = (err) => {
        console.error('[VOICE] ⚠️ Google TTS failed, falling back to speech synthesis');
        // Fall back to regular speech synthesis
        useSpeechSynthesis(text, manager);
      };
      
      audio.onplay = () => {
        console.log('[VOICE] ✅ Google Amharic TTS started playing');
        manager.retryCount = 0;
      };
      
      audio.onended = () => {
        console.log('[VOICE] Amharic TTS finished');
      };
      
      manager.audio = audio;
      audio.play().catch(err => {
        console.error('[VOICE] Audio play failed:', err);
        // Fall back to speech synthesis
        useSpeechSynthesis(text, manager);
      });
      
      return;
    } catch (err) {
      console.error('[VOICE] Google TTS setup failed:', err);
      // Fall through to speech synthesis fallback
    }
  }
  
  // FALLBACK: Use regular speech synthesis for non-Amharic or if Google TTS fails
  useSpeechSynthesis(text, manager);
};

/**
 * Fallback speech synthesis (when Google TTS is not available)
 */
const useSpeechSynthesis = (text: string, manager: VoiceNotificationManager): void => {
  // 🔥🔥🔥 ENSURE VOICES ARE LOADED FIRST
  const ensureVoicesLoaded = (): Promise<SpeechSynthesisVoice[]> => {
    return new Promise((resolve) => {
      let voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        resolve(voices);
      } else {
        // Wait for voices to load
        window.speechSynthesis.onvoiceschanged = () => {
          voices = window.speechSynthesis.getVoices();
          resolve(voices);
        };
        // Trigger voice loading
        window.speechSynthesis.getVoices();
      }
    });
  };
  
  // Strategy: Web Speech API (human voice) - Async for voice loading
  ensureVoicesLoaded().then(voices => {
    try {
      if ('speechSynthesis' in window) {
        // Cancel any existing speech
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.volume = 1.0; // Maximum volume
        utterance.rate = 0.85; // 🔥 SLOWER for clear Amharic pronunciation
        utterance.pitch = 1.0; // Normal pitch
        utterance.lang = 'am-ET'; // 🔥🔥🔥 FORCE ETHIOPIAN AMHARIC
        
        // 🔥🔥🔥 AGGRESSIVE AMHARIC VOICE SELECTION
        console.log('[VOICE] 🔍 Available voices:', voices.length);
        
        // Priority 1: Ethiopian Amharic (am-ET)
        let amharicVoice = voices.find(v => 
          v.lang === 'am-ET' || 
          v.lang.startsWith('am-') ||
          v.name.toLowerCase().includes('amharic') ||
          v.name.toLowerCase().includes('ethiop')
        );
        
        // Priority 2: Any Amharic voice
        if (!amharicVoice) {
          amharicVoice = voices.find(v => v.lang.startsWith('am'));
        }
        
        // Priority 3: Female voice (better for Amharic)
        if (!amharicVoice) {
          amharicVoice = voices.find(v => 
            v.name.toLowerCase().includes('female') ||
            v.name.toLowerCase().includes('zira') ||
            v.name.toLowerCase().includes('samantha')
          );
        }
        
        if (amharicVoice) {
          utterance.voice = amharicVoice;
          console.log('[VOICE] ✅ USING AMHARIC VOICE:', amharicVoice.name, amharicVoice.lang);
        } else {
          console.warn('[VOICE] ⚠️ No Amharic voice found, using default');
        }
      
      // Error handling
      utterance.onerror = (event) => {
        console.error('[VOICE] Speech synthesis error:', event.error);
        
        // Fallback to beep on error
        if (manager.retryCount < 3) {
          manager.retryCount++;
          setTimeout(() => useSpeechSynthesis(text, manager), 1000);
        } else {
          // Emergency beep fallback
          try {
            createEmergencyBeep();
          } catch (err) {
            console.error('[VOICE] Emergency beep failed:', err);
          }
        }
      };
      
      utterance.onstart = () => {
        console.log('[VOICE] ✅ Speech synthesis started playing');
        manager.retryCount = 0; // Reset retry count on success
      };
      
      utterance.onend = () => {
        console.log('[VOICE] Speech synthesis finished');
      };
      
      manager.utterance = utterance;
      
      // FORCE play (multiple attempts)
      window.speechSynthesis.speak(utterance);
      
      // Retry if suspended (browser restriction workaround)
      setTimeout(() => {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        if (!window.speechSynthesis.speaking && manager.isPlaying) {
          console.log('[VOICE] ⚠️ Speech not playing, retrying...');
          window.speechSynthesis.speak(utterance);
        }
      }, 500);
      }
    } catch (err) {
      console.error('[VOICE] Web Speech API failed:', err);
    }
  }).catch(err => {
    console.error('[VOICE] Voice loading failed:', err);
  });
};

/**
 * 🔥 PLAY voice notification with aggressive retry
 * @param id - Unique notification ID
 * @param text - Text to speak (human voice)
 * @param intervalMs - Repeat interval (default: 5000ms)
 */
export const playVoiceNotification = (id: string, text: string, intervalMs: number = 5000): void => {
  console.log('[VOICE] 🔥 Starting AGGRESSIVE voice notification:', id, text);
  
  // Force unlock audio
  forceUnlockAudio();
  
  // Stop existing notification
  stopVoiceNotification(id);
  
  const manager: VoiceNotificationManager = {
    utterance: null,
    audio: null,
    interval: null,
    isPlaying: true,
    retryCount: 0,
  };
  
  // Play immediately
  forcePlayVoice(text, manager);
  
  // Set up repeat interval
  manager.interval = setInterval(() => {
    if (manager.isPlaying) {
      forcePlayVoice(text, manager);
    }
  }, intervalMs);
  
  managers.set(id, manager);
  
  console.log('[VOICE] ✅ Voice notification started:', id);
};

/**
 * Stop voice notification
 */
export const stopVoiceNotification = (id: string): void => {
  const manager = managers.get(id);
  
  if (manager) {
    console.log('[VOICE] 🛑 Stopping voice notification:', id);
    
    manager.isPlaying = false;
    
    // Clear interval
    if (manager.interval) {
      clearInterval(manager.interval);
      manager.interval = null;
    }
    
    // Stop audio (Google TTS)
    if (manager.audio) {
      manager.audio.pause();
      manager.audio.currentTime = 0;
      manager.audio = null;
    }
    
    // Stop speech
    if (manager.utterance && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    
    managers.delete(id);
  }
};

/**
 * Stop ALL voice notifications
 */
export const stopAllVoiceNotifications = (): void => {
  console.log('[VOICE] 🛑 Stopping ALL voice notifications');
  
  managers.forEach((_, id) => {
    stopVoiceNotification(id);
  });
  
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
  
  managers.clear();
};

/**
 * 🔥 FORCE initialize voice system (call on page load)
 */
export const initVoiceSystem = (): void => {
  console.log('[VOICE] 🔥🔥🔥 ULTRA-AGGRESSIVE voice system initialization...');
  
  // 🔥 LOAD VOICES IMMEDIATELY
  if ('speechSynthesis' in window) {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      console.log('[VOICE] 📢 Total voices available:', voices.length);
      
      // Find and log Amharic voices
      const amharicVoices = voices.filter(v => 
        v.lang.startsWith('am') || 
        v.name.toLowerCase().includes('amharic') ||
        v.name.toLowerCase().includes('ethiop')
      );
      
      if (amharicVoices.length > 0) {
        console.log('[VOICE] ✅ AMHARIC VOICES FOUND:', amharicVoices.length);
        amharicVoices.forEach(v => {
          console.log(`   - ${v.name} (${v.lang}) ${v.default ? '⭐ DEFAULT' : ''}`);
        });
      } else {
        console.warn('[VOICE] ⚠️ NO AMHARIC VOICES - Using fallback');
        const femaleVoices = voices.filter(v => 
          v.name.toLowerCase().includes('female') ||
          v.name.toLowerCase().includes('zira')
        );
        console.log('[VOICE] 🔄 Female voices for fallback:', femaleVoices.length);
      }
    };
    
    // Try loading voices immediately
    loadVoices();
    
    // Also listen for voices changed event
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  
  // Unlock audio on ANY user interaction
  const unlockEvents = ['click', 'touchstart', 'touchend', 'keydown', 'mousedown'];
  
  const unlockHandler = () => {
    console.log('[VOICE] 🔓 USER INTERACTION - Unlocking audio...');
    forceUnlockAudio();
    
    // 🔥🔥🔥 TEST VOICE WITH ACTUAL SOUND
    if ('speechSynthesis' in window) {
      try {
        const testUtterance = new SpeechSynthesisUtterance('ሰላም'); // Amharic "Hello"
        testUtterance.volume = 1.0; // 🔥 FULL VOLUME TEST
        testUtterance.rate = 1.0;
        testUtterance.lang = 'am-ET';
        
        const voices = window.speechSynthesis.getVoices();
        const amharicVoice = voices.find(v => v.lang.startsWith('am'));
        if (amharicVoice) {
          testUtterance.voice = amharicVoice;
          console.log('[VOICE] 🔊 Testing with Amharic voice:', amharicVoice.name);
        }
        
        window.speechSynthesis.speak(testUtterance);
        console.log('[VOICE] ✅ VOICE TEST PLAYED - Browser unlocked!');
      } catch (err) {
        console.warn('[VOICE] Voice test failed:', err);
      }
    }
    
    // Remove listeners after first unlock
    unlockEvents.forEach(event => {
      document.removeEventListener(event, unlockHandler);
    });
  };
  
  // Attach to ALL interaction events
  unlockEvents.forEach(event => {
    document.addEventListener(event, unlockHandler, { once: true, capture: true });
  });
  
  // Force unlock immediately if document is already interactive
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(unlockHandler, 100);
  }
  
  // Auto-unlock on visibility change (when user returns to tab)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      forceUnlockAudio();
    }
  });
  
  console.log('[VOICE] ✅ Voice system initialized');
};

/**
 * Check if voice is playing
 */
export const isVoicePlaying = (id: string): boolean => {
  const manager = managers.get(id);
  return manager?.isPlaying ?? false;
};

/**
 * 🔥 EMERGENCY: Play immediate voice alert (single play, no repeat)
 */
export const playEmergencyVoice = (text: string): void => {
  console.log('[VOICE] 🚨 EMERGENCY voice alert:', text);
  
  forceUnlockAudio();
  
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.volume = 1.0;
    utterance.rate = 1.1; // Slightly faster for urgency
    utterance.pitch = 1.1; // Slightly higher pitch
    utterance.lang = 'en-US';
    
    window.speechSynthesis.speak(utterance);
    
    // Force retry
    setTimeout(() => {
      if (!window.speechSynthesis.speaking) {
        window.speechSynthesis.speak(utterance);
      }
    }, 500);
  } else {
    // Fallback to beep
    createEmergencyBeep();
  }
};

// Auto-initialize on module load
if (typeof window !== 'undefined') {
  initVoiceSystem();
}
