# 🔊 Voice Notification System - ELOPIA Coffee

## Overview
Simple, clean English voice notification system for waiter alerts when orders are ready from kitchen.

## Features

### ✅ What It Does
- **Simple English Voice**: Says "Order ready from Kitchen 1" or "Order ready from Kitchen 2"
- **Auto Kitchen Detection**: Reads `order.assignedKitchen` field to determine kitchen number
- **No Interruptions**: Plays full sentence before repeating
- **Smart Repeating**: Repeats every 6 seconds AFTER finishing the sentence
- **No Double Sounds**: Uses `isSpeaking` flag to prevent overlapping speech
- **No ENABLE SOUND Button**: Voice plays automatically after user interaction

### ❌ What It Doesn't Do
- No Amharic voice (completely removed)
- No "Attention, attention" prefix
- No beep sounds
- No Google Translate TTS
- No complex audio unlocking

## How It Works

```
Kitchen marks order ready
    ↓
System detects order.assignedKitchen
    ↓
Voice says: "Order ready from Kitchen 1" (or 2)
    ↓
Voice completes full sentence
    ↓
Wait 6 seconds
    ↓
Repeat until waiter acknowledges
```

## Technical Details

### Kitchen Detection Logic
```typescript
const kitchenNumber = order.assignedKitchen === 'kitchen2' ? '2' : '1';
const voiceMessage = `Order ready from Kitchen ${kitchenNumber}`;
```

### Voice Settings
- **Language**: `en-US` (English)
- **Volume**: `1.0` (maximum)
- **Rate**: `0.9` (slightly slower for clarity)
- **Pitch**: `1.0` (normal)
- **Repeat Interval**: 6000ms (6 seconds after speech ends)

### Anti-Interruption Mechanism
```typescript
interface VoiceNotificationManager {
  isSpeaking: boolean; // Tracks if currently speaking
  // ...
}

if (manager.isSpeaking) {
  console.log('[VOICE] ⏳ Still speaking, skipping this cycle...');
  return; // Don't interrupt current speech
}
```

## Code Locations

### Main Files
1. **Voice Service**: `packages/frontend/src/services/voiceNotification.ts`
   - Handles speech synthesis
   - Manages voice notifications
   - Prevents interruptions

2. **Waiter Page**: `packages/frontend/src/pages/WaiterPage.tsx`
   - Triggers voice when order ready
   - Detects kitchen number
   - Shows browser notifications

### Key Functions
- `playVoiceNotification(id, text, intervalMs)` - Play voice with repeat
- `stopVoiceNotification(id)` - Stop specific voice
- `stopAllVoiceNotifications()` - Stop all voices

## Browser Compatibility
- **Modern Browsers**: Chrome, Edge, Safari, Firefox
- **Speech API**: Uses Web Speech API (`window.speechSynthesis`)
- **Autoplay**: Works after any user interaction (click, tap, etc.)

## Testing

### Test Scenarios
1. ✅ Order ready from Kitchen 1 → Voice: "Order ready from Kitchen 1"
2. ✅ Order ready from Kitchen 2 → Voice: "Order ready from Kitchen 2"
3. ✅ Voice completes full sentence before repeating
4. ✅ No overlapping speech when multiple orders ready
5. ✅ Voice stops when waiter acknowledges order

### Console Logs to Check
```
[VOICE] 🔊 Starting voice notification: waiter-order-ready Order ready from Kitchen 1
[VOICE] ✅ Started speaking: Order ready from Kitchen 1
[VOICE] ✅ Finished speaking: Order ready from Kitchen 1
[WAITER] ✅ Voice: Order ready from Kitchen 1
```

## Troubleshooting

### Voice Not Playing?
1. **User Interaction Required**: Click anywhere on the page first (browser security)
2. **Check Console**: Look for `[VOICE]` logs
3. **Volume**: Ensure system volume is not muted
4. **Browser Support**: Check if browser supports Speech Synthesis API

### Wrong Kitchen Number?
- Check `order.assignedKitchen` field in database
- Should be `'kitchen1'` or `'kitchen2'`
- Defaults to Kitchen 1 if not set

### Voice Interrupted?
- Check `isSpeaking` flag in console logs
- Should show: `[VOICE] ⏳ Still speaking, skipping this cycle...`
- If not, check that `onstart` and `onend` events are firing

## Future Enhancements (If Needed)
- [ ] Support for Kitchen 3, 4, etc.
- [ ] Multiple language support
- [ ] Voice speed/volume controls
- [ ] Custom voice phrases
- [ ] Voice for table calls

## Commits
- Initial: `962dd70` - Simplified to English voice
- Fix: `3c9acc5` - Corrected voice message in event listener

---
**Last Updated**: January 2025
**Status**: ✅ Production Ready
