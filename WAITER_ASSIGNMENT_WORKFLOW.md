# Waiter Assignment & Call Workflow

## Overview

For tables to receive calls and route them to the correct waiter, each table must be assigned to a specific waiter first.

---

## Required Setup Before Customer Calls

### Step 1: Ensure Waiter Accounts Exist
- Admin creates waiter accounts in the system
- Waiters are visible in Tables → Waiters section

### Step 2: Assign Tables to Waiters
**Location:** Tables page → Waiters section

**Steps:**
1. Scroll down to "Waiters" section
2. Click on a waiter name (e.g., "Ahmed Hassan")
3. Modal opens showing all available tables
4. Click table numbers to assign/unassign (green = assigned)
5. Click "Save Assignment" button
6. Waiter now has tables assigned

**Result:**
- Tables show in "Tables Assigned" count
- Assigned table numbers appear as badges

---

## Call Flow with Assigned Waiters

### Complete Workflow

```
┌─────────────────────────────────────────────────────────────┐
│ STEP 1: ADMIN ASSIGNS TABLES TO WAITER                      │
│ - Tables section → Click Waiter                             │
│ - Click table numbers to assign                             │
│ - Save Assignment                                           │
│ Result: Waiter.assignedWaiterId set on table               │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ STEP 2: CUSTOMER MAKES CALL                                 │
│ - Customer clicks "📞 Call Waiter"                          │
│ - System checks: Is a waiter assigned to this table?        │
│ - If NO → Alert: "No waiter assigned to this table"         │
│ - If YES → Create call with assignedWaiterId               │
│ Result: Call created with waiter assignment info            │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ STEP 3: ONLY ASSIGNED WAITER SEES CALL                      │
│ - Call routed to specific waiter only                       │
│ - Other waiters DON'T see this call                         │
│ - Prevents wrong waiter responding                          │
│ Result: Correct waiter notified                             │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ STEP 4: WAITER ACCEPTS CALL                                 │
│ - Waiter clicks "✓ Accept Call"                             │
│ - Table status changes to "Call Accepted"                   │
│ - Waiter goes to Menu page                                  │
│ Result: Call accepted, order taking begins                  │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ STEP 5: ORDER COMPLETE & RESET                              │
│ - Waiter clicks "✓ Order Complete"                          │
│ - Table resets to "Available"                               │
│ - Next customer can call                                    │
│ Result: Table ready for new service cycle                   │
└─────────────────────────────────────────────────────────────┘
```

---

## Important: Waiter Assignment Check

### What Happens if No Waiter is Assigned?

When customer tries to call without assigned waiter:

```
⚠️ Alert Message:
"No waiter assigned to this table. 
Please assign a waiter first."
```

**Solution:**
1. Admin goes to Tables page
2. Tables → Waiters section
3. Click waiter to assign
4. Select tables and save
5. Now customer can call

---

## Aggressive Call Filtering

### Why Only Assigned Waiter Sees Calls?

The system uses **aggressive filtering** to ensure:

✅ **Correct waiter serves correct table**
- Waiter 1 assigned to tables 1-5 → Only sees calls from 1-5
- Waiter 2 assigned to tables 6-10 → Only sees calls from 6-10
- Call isolation prevents confusion

✅ **Prevents call routing errors**
- No accidental missed calls
- No wrong waiter responding
- Clear responsibility boundaries

### How It Works

```javascript
// In WaiterPage.tsx
const assignedTableIds = tables
  .filter((t) => t.assignedWaiterId === waiterId)
  .map((t) => t.id);

const filteredWaiterCalls = waiterCalls
  .filter((c) => assignedTableIds.includes(c.tableId));
```

This means:
1. Get all tables assigned to current waiter
2. Get all calls for those specific tables
3. Show ONLY those calls
4. Ignore all other calls

---

## Call Data Structure

### When Customer Calls with Assigned Waiter

```json
{
  "id": "call-1724099400000",
  "tableId": "table-123",
  "tableNumber": "4",
  "assignedWaiterId": "waiter-001",
  "status": "pending",
  "timestamp": "5:21:40 PM"
}
```

**Key:** `assignedWaiterId` matches waiter ID from table assignment

---

## API Calls Made

### 1. Create Call with Waiter Info
```
POST /api/waiter-calls
{
  "id": "call-1724099400000",
  "tableId": "table-123",
  "tableNumber": "4",
  "assignedWaiterId": "waiter-001",
  "status": "pending",
  "timestamp": "5:21:40 PM"
}
```

### 2. Update Table with Assignment
```
PUT /api/tables/{tableId}
{
  "status": "call-pending",
  "callTime": "5:21:40 PM",
  "assignedWaiterId": "waiter-001"
}
```

---

## Testing Waiter Assignment

### Test Scenario 1: Assign Tables

1. **Create multiple waiters** (via API or admin panel)
2. **Go to Tables section**
3. **Scroll to Waiters section**
4. **Click Waiter 1** → Select tables 1, 2, 3 → Save
5. **Click Waiter 2** → Select tables 4, 5, 6 → Save
6. **Verify:** Each waiter shows assigned table count

### Test Scenario 2: Call Routing

1. **Table 1 calls** (assigned to Waiter 1)
2. **Login as Waiter 1** → See call in Incoming Calls ✅
3. **Login as Waiter 2** → DON'T see call ✅
4. **Waiter 1 accepts** → Table shows "Call Accepted"
5. **Waiter 1 completes order** → Table resets

### Test Scenario 3: No Assignment Error

1. **Create new table** (not assigned to any waiter)
2. **Table clicks "Call Waiter"**
3. **Alert appears:** "No waiter assigned to this table"
4. **Assign waiter to table**
5. **Try calling again** → Works ✅

---

## Troubleshooting

### Issue: Call button says "No waiter assigned"
**Cause:** Table doesn't have `assignedWaiterId` set

**Solution:**
1. Go to Tables → Waiters section
2. Click on a waiter
3. Assign this table
4. Save assignment
5. Now customer can call

---

### Issue: Waiter doesn't see incoming call
**Cause:** Call is assigned to different waiter

**Solution:**
1. Check which waiter is assigned to the table
2. Login as that waiter
3. Should see the call
4. Other waiters won't see it (by design)

---

### Issue: Call appears for multiple waiters
**Cause:** Table assigned to multiple waiters (not supported)

**Solution:**
1. Each table can only have ONE assigned waiter
2. Remove table from other waiters
3. Keep only one assignment active

---

## Best Practices

✅ **DO:**
- Assign each table to exactly one waiter
- Change assignment only if waiter goes on break
- Verify assignments in Waiters section before service
- Check that all tables are assigned before opening

❌ **DON'T:**
- Leave tables unassigned
- Assign same table to multiple waiters
- Forget to reassign when waiters swap
- Leave calls pending too long

---

## Data Model

### Table with Assignment
```typescript
interface Table {
  id: string;
  number: string;
  status: 'available' | 'occupied' | 'call-pending' | 'call-accepted';
  assignedWaiterId?: string;  // Links to waiter
  callTime?: string;
  acceptedTime?: string;
}
```

### Waiter Call with Assignment
```typescript
interface WaiterCall {
  id: string;
  tableId: string;
  tableNumber: string;
  assignedWaiterId?: string;  // Ensures routing
  status: 'pending' | 'accepted' | 'completed';
  timestamp: string;
  acceptedAt?: string;
}
```

---

## Summary

The workflow requires:

1. **Admin creates waiters** in system
2. **Admin assigns tables to waiters** in Tables page
3. **Customer calls** → System checks for assigned waiter
4. **Call routed ONLY to assigned waiter** (aggressive filtering)
5. **Waiter accepts and completes** order
6. **Table resets** for next customer

This ensures:
- ✅ Correct waiter serves correct table
- ✅ No missed calls
- ✅ No wrong waiter confusion
- ✅ Professional service workflow
