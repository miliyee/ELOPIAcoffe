# Table Call & Service Workflow

## Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│ CUSTOMER AT TABLE                                               │
└─────────────────────────────────────────────────────────────────┘
                              ↓
                    📞 CUSTOMER CALLS WAITER
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ TABLE STATUS: "📞 Call Pending"                                 │
│ - List shows yellow "Call Pending" status                       │
│ - "🔄 Reset" button available to cancel call                    │
│ - Waiter notification appears on Waiter page                    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
                    ✓ WAITER ACCEPTS CALL
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ TABLE STATUS: "✓ Call Accepted"                                 │
│ - List shows green "Call Accepted" status                       │
│ - "🔄 Reset" button available                                   │
│ - Modal shows "✓ Order Complete" button (CLICKABLE!)            │
└─────────────────────────────────────────────────────────────────┘
                              ↓
              WAITER TAKES ORDER & SERVES TABLE
                              ↓
                    ✓ CLICK "Order Complete"
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ TABLE STATUS: "✓ Available" (RESET!)                            │
│ - List shows green "Available" status                           │
│ - "📞 Call" button available again                              │
│ - Ready for next customer call                                  │
│ - Modal closes automatically                                    │
└─────────────────────────────────────────────────────────────────┘
```

---

## Step-by-Step Workflow

### Step 1: Customer Calls Waiter
**Action:** Customer uses QR code or menu to call waiter

**What happens:**
- Table opens in customer view
- Customer clicks "📞 Call Waiter" button
- Table status changes to "📞 Call Pending"

**In Admin Tables View:**
- Table shows yellow status badge
- "🔄 Reset" button appears (to cancel if needed)

**In Waiter Page:**
- New call appears in "Incoming Calls" section
- Shows table number and call time
- Red animated notification

---

### Step 2: Waiter Accepts Call
**Action:** Waiter clicks "✓ Accept Call" button in Incoming Calls section

**What happens:**
- Waiter is notified call was accepted
- Table status changes to "✓ Call Accepted"
- Call moves to "Accepted Calls" history section

**In Admin Tables View:**
- Table shows green status badge: "✓ Call Accepted"
- "🔄 Reset" button still available
- Modal shows "✓ Order Complete" button

---

### Step 3: Waiter Takes Order
**Action:** Waiter clicks table → redirects to Menu page

**What happens:**
- Waiter can see menu categories and items
- Waiter takes customer's order
- Order is recorded in system

---

### Step 4: Order Complete & Table Reset
**Action:** Waiter clicks "✓ Order Complete" button in table modal

**What happens:**
1. ✅ Table status resets to "✓ Available"
2. ✅ Call times cleared (callTime & acceptedTime removed)
3. ✅ Modal closes automatically
4. ✅ Table ready for next customer call

**In Admin Tables View:**
- Table shows green status badge: "✓ Available"
- "📞 Call" button appears again
- Table is ready for next cycle

---

## Button Reference

### Table List View (Tables Section)

| Status | Button(s) | Action |
|--------|-----------|--------|
| Available | 📞 Call | Customer calls waiter → status = "Call Pending" |
| Available | 🔗 Link | Copy QR link to clipboard |
| Available | 📱 QR | Open QR code modal (print) |
| Call Pending | 🔄 Reset | Cancel call → status = "Available" |
| Call Accepted | 🔄 Reset | Cancel accepted call → status = "Available" |

### Table Modal (Detail View)

| Status | Button | Action |
|--------|--------|--------|
| Available | 📞 Call Waiter | Same as list view |
| Call Pending | ⏳ Waiter Called... | Status display (no action) |
| Call Accepted | ✓ Order Complete | Reset table → "Available" |

### Waiter Page (Waiter View)

| Section | Button | Action |
|---------|--------|--------|
| Incoming Calls | ✓ Accept Call | Accept call → table status = "Call Accepted" |
| Accepted Calls | (Display) | Shows tables currently being served |

---

## Common Scenarios

### Scenario 1: Cancel a Call
**Situation:** Customer calls waiter but then doesn't need help

**Solution:**
1. Go to Tables section
2. Click the table with yellow "Call Pending" status
3. Click "🔄 Reset" button
4. Table returns to "Available" status

---

### Scenario 2: Waiter Forgets to Complete Order
**Situation:** Waiter serves table but forgets to click "Order Complete"

**Solution:**
1. Admin can click "🔄 Reset" button in table list
2. Table automatically resets to "Available"
3. Table can receive new calls

---

### Scenario 3: Multiple Waiters, Same Table
**Situation:** Different waiters need to handle same table

**Solution:**
1. Table assignments are managed in Tables → Waiters section
2. Click waiter to see assigned tables
3. Only that waiter receives calls for assigned tables
4. Any waiter can manually reset table status

---

## Status Legend

| Status | Color | Icon | Meaning |
|--------|-------|------|---------|
| Available | 🟢 Green | ✓ | Table ready for new customers |
| Occupied | 🔵 Blue | ⊙ | Table has customers but no active call |
| Call Pending | 🟡 Yellow | 📞 | Customer called waiter, waiting to accept |
| Call Accepted | 🟢 Green | ✓ | Waiter accepted, currently serving |

---

## API Endpoints Used

### When Customer Calls Waiter
```
POST /api/waiter-calls (create new call)
PUT /api/tables/{tableId} (update status to "call-pending")
```

### When Waiter Accepts Call
```
PUT /api/waiter-calls/{callId} (update status to "accepted")
PUT /api/tables/{tableId} (update status to "call-accepted")
```

### When Order is Complete
```
PUT /api/tables/{tableId} (reset status to "available")
```

---

## Troubleshooting

### Issue: Call button not showing
**Cause:** Table status is not "available" or "occupied"

**Solution:**
- Check table status in list view
- Use "🔄 Reset" button to return to available
- Verify table is properly created

---

### Issue: Order Complete button not showing
**Cause:** Table status is not "call-accepted"

**Solution:**
- Ensure waiter accepted the call first
- Check table shows green "Call Accepted" status
- Open table modal again

---

### Issue: Waiter doesn't see incoming call
**Cause:** Waiter is not assigned to that table

**Solution:**
1. Go to Tables → Waiters section
2. Click on waiter
3. Assign the table number to waiter
4. Save assignments
5. Make new call - waiter should see it

---

## Best Practices

✅ **DO:**
- Always complete order before resetting table
- Assign tables to specific waiters for better service
- Use Reset button only for cancelled calls
- Check Waiter page regularly for incoming calls

❌ **DON'T:**
- Delete tables (use Reset instead)
- Leave tables in "Call Accepted" status
- Assign same table to multiple waiters
- Forget to click "Order Complete"

---

## Testing the Workflow

### Test 1: Complete Call-to-Complete Cycle
1. Open Tables section
2. Click a table
3. Click "📞 Call Waiter"
4. Check Waiter page - see incoming call
5. As waiter, click "✓ Accept Call"
6. Back in table modal, click "✓ Order Complete"
7. Verify table returns to "Available"

### Test 2: Cancel a Call
1. Click table → "📞 Call Waiter"
2. Table shows "Call Pending"
3. Click "🔄 Reset" button
4. Verify table returns to "Available"

### Test 3: Multiple Tables
1. Create multiple tables
2. Make calls from different tables
3. Waiter should see all calls
4. Accept and complete each in sequence
5. All should reset to "Available"

---

## Next Enhancements

- [ ] Add order tracking (dishes being prepared)
- [ ] Add payment processing
- [ ] Add customer bill display
- [ ] Add tip calculation
- [ ] Add table merge/split functionality
- [ ] Add estimated wait time display
- [ ] Add kitchen integration
- [ ] Add analytics dashboard

---

## Summary

The workflow ensures:
- ✅ Smooth customer-to-waiter communication
- ✅ Clear table status visibility
- ✅ Organized waiter task management
- ✅ Automatic reset for next service cycle
- ✅ Multi-waiter coordination
