/**
 * 🔊 SIMPLE VOICE NOTIFICATION SERVICE
 * Plays full voice message without interruption
 * "Order ready from Kitchen 1" or "Kitchen 2"
 */

interface VoiceNotificationManager {
  utterance: SpeechSynthesisUtterance | null;
  interval: NodeJS.Timeout | null;
  isPlaying: boolean;
  isSpeaking: boolean; // NEW: Track if currently speaking
}

const managers: Map<string, VoiceNotificationManager> = new Map();

/**
 * 🔥 Play voice notification - SIMPLE AND CLEAN
 * Plays full sentence without interruption, then repeats
 * @param id - Unique notification ID
 * @param text - Text to speak (e.g., "Order ready from Kitchen 1")
 * @param intervalMs - Repeat interval AFTER full speech ends (default: 5000ms)
 */
export const playVoiceNotification = (id: string, text: string, intervalMs: number = 5000): void => {
  console.log('[VOICE] 🔊 Starting voice notification:', id, text);
  
  // Stop existing notification with same ID
  stopVoiceNotification(id);
  
  const manager: VoiceNotificationManager = {
    utterance: null,
    interval: null,
    isPlaying: true,
    isSpeaking: false,
  };
  
  managers.set(id, manager);
  
  const speakMessage = () => {
    if (!manager.isPlaying) return;
    if (manager.isSpeaking) {
      console.log('[VOICE] ⏳ Still speaking, skipping this cycle...');
      return; // Don't interrupt current speech
    }
    
    try {
      // Cancel any existing speech first
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.volume = 1.0; // Maximum volume
      utterance.rate = 0.9; // Slightly slower for clarity
      utterance.pitch = 1.0; // Normal pitch
      utterance.lang = 'en-US'; // English
      
      utterance.onstart = () => {
        console.log('[VOICE] ✅ Started speaking:', text);
        manager.isSpeaking = true;
      };
      
      utterance.onend = () => {
        console.log('[VOICE] ✅ Finished speaking:', text);
        manager.isSpeaking = false;
      };
      
      utterance.onerror = (event) => {
        console.error('[VOICE] ❌ Speech error:', event.error);
        manager.isSpeaking = false;
      };
      
      manager.utterance = utterance;
      window.speechSynthesis.speak(utterance);
      
    } catch (err) {
      console.error('[VOICE] Failed to speak:', err);
      manager.isSpeaking = false;
    }
  };
  
  // Play immediately
  speakMessage();
  
  // Set up repeat interval
  manager.interval = setInterval(speakMessage, intervalMs);
  
  console.log('[VOICE] ✅ Voice notification started');
};

/**
 * Stop voice notification
 */
export const stopVoiceNotification = (id: string): void => {
  const manager = managers.get(id);
  
  if (manager) {
    console.log('[VOICE] 🛑 Stopping voice notification:', id);
    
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
 * Check if voice is playing
 */
export const isVoicePlaying = (id: string): boolean => {
  const manager = managers.get(id);
  return manager?.isPlaying ?? false;
};

/**
 * 🔥 Initialize voice system (call on page load)
 */
export const initVoiceSystem = (): void => {
  console.log('[VOICE] 🔊 Voice system initialized');
  
  // Simple initialization - no complex unlocking needed
  // Browser will play voice after any user interaction
};

// Auto-initialize on module load
if (typeof window !== 'undefined') {
  initVoiceSystem();
}
