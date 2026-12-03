# 🔥 TESTING READY ORDER NOTIFICATIONS

## Build Info
- **Build:** `index-c60c9986.js` 
- **Commit:** bb5bcc8
- **Features:** Ultra aggressive logging + Global event system

## How to Test

### Step 1: Open Browser Console
1. Open waiter page
2. Press F12 to open DevTools
3. Go to Console tab
4. Clear console (click trash icon)

### Step 2: Check Event Listener Setup
Look for this log in console:
```
🔥🔥🔥 [WAITER] Setting up ready order event listener, waiterId: <your-waiter-id>
🔥🔥🔥 [WAITER] Adding event listener for ORDER_BECAME_READY
```

If you DON'T see this, the waiter page isn't setting up the listener!

### Step 3: Check OrderContext Polling
Every 1 second, you should see:
```
🔥 [OrderContext] Fetching orders from API (all kitchens)
✅ [OrderContext] Loaded X orders (Y ready, Z new ready)
🔥🔥🔥 [OrderContext] READY ORDER CHECK: { ... }
```

If you DON'T see this every second, the polling isn't working!

### Step 4: Mark Order as Ready in Kitchen
1. Keep waiter page open with console visible
2. Go to kitchen page (different tab/window)
3. Click "Ready" button on an order

### Step 5: Watch Console Logs
Within 1 second, you should see:

**In OrderContext:**
```
🔥🔥🔥 [OrderContext] FOUND NEW READY ORDER: { orderNumber: '#3206K1', ... }
🔥🔥🔥 [OrderContext] EMITTING READY ORDER EVENT: #3206K1
```

**In WaiterPage:**
```
🔥🔥🔥 [WAITER] READY ORDER EVENT RECEIVED! { order: {...} }
🔥🔥🔥 [WAITER] Checking order ownership: { ... }
🔥🔥🔥 [WAITER] THIS IS MY ORDER! Triggering notifications...
✅ [WAITER] Banner shown
✅ [WAITER] Sound played
✅ [WAITER] Voice played
✅ [WAITER] Browser notification shown
✅ [WAITER] Force update triggered
```

## What to Check

### If NO logs appear:
- Check if page is actually loading the new build (Ctrl+Shift+R to hard refresh)
- Check Network tab, verify index-c60c9986.js is loading

### If OrderContext logs appear BUT no "FOUND NEW READY ORDER":
- The order might already be in 'ready' status before you opened the page
- Try marking a different order as ready
- Check the "previousReadyIds" array in the logs

### If "EMITTING READY ORDER EVENT" appears BUT waiter doesn't receive it:
- Check if waiterId matches order.createdBy
- Look for "Not my order, skipping" message

### If event is received BUT notifications don't work:
- Check browser notification permission (should show in logs)
- Check if sound/voice services are initialized
- Look for error messages in console

## Quick Test Command
In browser console, manually trigger event:
```javascript
window.dispatchEvent(new CustomEvent('ORDER_BECAME_READY', {
  detail: {
    order: {
      orderNumber: 'TEST123',
      tableNumber: '5',
      createdBy: '<your-waiter-id>',
      status: 'ready'
    }
  }
}));
```

This should trigger ALL notifications immediately if the system is working!
