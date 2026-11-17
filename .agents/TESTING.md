# End-to-End Testing Guide
## ELOPIA Coffee Restaurant Management System

This document provides comprehensive testing instructions for the three critical fixes implemented in the restaurant management system:

1. **Waiter Assignment UI** - Assignments now save to MongoDB and persist
2. **Order Routing** - Orders route to correct kitchen based on waiter assignment  
3. **Kitchen Ready Banner** - Status syncs cross-device via polling

---

## Prerequisites

Before testing, ensure:
- MongoDB is running and connected
- Backend server is running (`npm run dev` in backend directory)
- Frontend is running (`npm start` in frontend directory)
- Browser developer console is open (F12) to view logs
- Multiple devices/browsers available for cross-device testing

---

## Test 1: Waiter Assignment Save & Load

### Objective
Verify that waiter assignments persist to MongoDB and reload correctly after page refresh.

### Steps

1. **Open Tables page as admin**
   - Navigate to `/tables` or click "Tables" in navigation
   - Ensure you have admin privileges

2. **In Kitchen 1 section, assign Waiter 1 to tables 1, 2, 3**
   - Locate the "Kitchen 1 Waiter Assignment" section
   - Select "Waiter 1" from the waiter dropdown
   - Check the checkboxes for tables 1, 2, and 3
   - Verify the selected tables are highlighted

3. **In Kitchen 2 section, assign Waiter 2 to tables 4, 5, 6**
   - Locate the "Kitchen 2 Waiter Assignment" section
   - Select "Waiter 2" from the waiter dropdown
   - Check the checkboxes for tables 4, 5, and 6
   - Verify the selected tables are highlighted

4. **Click "Save Assignments" for both kitchens**
   - Click the "Save Assignments" button in Kitchen 1 section
   - Click the "Save Assignments" button in Kitchen 2 section
   - Wait for confirmation messages

5. **Refresh the page**
   - Press F5 or click browser refresh button
   - Wait for page to fully reload

6. **Verify assignments still show correctly**
   - Check Kitchen 1 section: Waiter 1 should be selected with tables 1, 2, 3 checked
   - Check Kitchen 2 section: Waiter 2 should be selected with tables 4, 5, 6 checked

7. **Open Waiter page as Waiter 1**
   - Navigate to `/waiter/waiter1` or select "Waiter 1" from waiter selection
   - View the assigned tables section

8. **Verify assigned tables (1, 2, 3) show correctly**
   - Confirm tables 1, 2, and 3 are displayed in the waiter's interface
   - Verify only these tables appear for this waiter

### Expected Results

✅ **Success message after save**
   - Toast/alert shows "Assignments saved successfully for Kitchen 1"
   - Toast/alert shows "Assignments saved successfully for Kitchen 2"

✅ **Assignments persist after refresh**
   - Kitchen 1: Waiter 1 + Tables [1, 2, 3] still selected
   - Kitchen 2: Waiter 2 + Tables [4, 5, 6] still selected

✅ **WaiterPage shows correct table assignments**
   - Waiter 1 sees only tables 1, 2, 3 in their interface
   - Tables are properly displayed and interactive

✅ **Console shows:**
   ```
   [ASSIGNMENT] Saved to kitchen1: waiter1, [1,2,3]
   [ASSIGNMENT] Saved to kitchen2: waiter2, [4,5,6]
   ```

### Pass/Fail Criteria

- ❌ **FAIL** if assignments disappear after refresh
- ❌ **FAIL** if console shows any error messages
- ❌ **FAIL** if WaiterPage shows incorrect tables
- ✅ **PASS** if all expected results are met

---

## Test 2: Order Routing to Correct Kitchen

### Objective
Verify that orders are automatically routed to the correct kitchen based on waiter assignments.

### Prerequisites
- **Must complete Test 1 first** (assignments must be saved to MongoDB)
- Waiter 1 assigned to Tables 1-3 (Kitchen 1)
- Waiter 2 assigned to Tables 4-6 (Kitchen 2)

### Steps

1. **Complete Test 1 (assignments must be saved)**
   - Verify assignments are in place from Test 1
   - If not, run Test 1 first

2. **Open Waiter page as Waiter 1 (assigned to Kitchen 1)**
   - Navigate to `/waiter/waiter1`
   - Verify tables 1, 2, 3 are visible

3. **Accept call from Table 1**
   - Simulate or trigger a call from Table 1
   - Click "Accept Call" button
   - Verify call is accepted

4. **Create order with items**
   - Add menu items to the order (e.g., Coffee, Sandwich)
   - Set quantities
   - Click "Submit Order" or "Send to Kitchen"
   - Wait for confirmation

5. **Open Kitchen 1 page - verify order appears**
   - Navigate to `/kitchen/kitchen1` or select Kitchen 1
   - Check the orders list
   - Verify the order from Table 1 is displayed

6. **Open Kitchen 2 page - verify order DOES NOT appear**
   - Navigate to `/kitchen/kitchen2` or select Kitchen 2
   - Check the orders list
   - Verify the order from Table 1 is **NOT** displayed

7. **Repeat for Waiter 2 (assigned to Kitchen 2) with Table 4**
   - Open `/waiter/waiter2`
   - Accept call from Table 4
   - Create order with items
   - Submit order

8. **Verify order appears in Kitchen 2, not Kitchen 1**
   - Open Kitchen 2 page - verify Table 4 order **IS** present
   - Open Kitchen 1 page - verify Table 4 order is **NOT** present

### Expected Results

✅ **Order from Table 1 (Waiter 1) only in Kitchen 1**
   - Kitchen 1 displays the order
   - Order shows correct table number (1)
   - Order shows correct items and quantities

✅ **Order from Table 4 (Waiter 2) only in Kitchen 2**
   - Kitchen 2 displays the order
   - Order shows correct table number (4)
   - Order shows correct items and quantities

✅ **No cross-contamination**
   - Kitchen 1 does NOT show orders from Kitchen 2 waiters
   - Kitchen 2 does NOT show orders from Kitchen 1 waiters

✅ **Console shows:**
   ```
   [ORDER] Auto-assigned to kitchen1 based on waiter + table
   [ORDER] Auto-assigned to kitchen2 based on waiter + table
   ```

### Pass/Fail Criteria

- ❌ **FAIL** if order appears in wrong kitchen
- ❌ **FAIL** if order appears in both kitchens
- ❌ **FAIL** if order doesn't appear in any kitchen
- ❌ **FAIL** if console shows assignment errors
- ✅ **PASS** if orders route correctly to assigned kitchens only

---

## Test 3: Kitchen Ready Banner Cross-Device Sync

### Objective
Verify that when an order is marked "ready" in one device, the ready banner appears on other devices viewing the same kitchen within 10 seconds.

### Prerequisites
- At least 2 devices/browsers available (Desktop + Mobile, or 2 browser windows)
- Both devices on the same network/backend
- Active orders in kitchen(s)

### Steps

1. **Open Kitchen 1 page on Device A (desktop)**
   - Navigate to `/kitchen/kitchen1` on your primary device
   - Log in if necessary
   - Verify you can see active orders

2. **Open Kitchen 1 page on Device B (mobile/another browser)**
   - On a second device or browser window, navigate to `/kitchen/kitchen1`
   - Log in if necessary
   - Verify you can see the same active orders

3. **On Device A, mark an order as "ready"**
   - Click the order card or order details
   - Click "Mark as Ready" or change status to "Ready"
   - Verify the status updates immediately on Device A

4. **Wait 10 seconds**
   - Keep both devices visible
   - Monitor Device B for changes
   - Wait up to 10 seconds for polling to trigger

5. **Check Device B - verify ready banner appears**
   - Look for a banner/notification on Device B
   - Banner should appear without manual refresh
   - Note the time it took to appear

6. **Verify banner shows "Order #X is ready for Table Y"**
   - Check banner text includes order number
   - Check banner text includes table number
   - Verify the information matches the order marked ready

7. **Repeat test with Kitchen 2 pages**
   - Open Kitchen 2 on both devices
   - Mark an order ready on Device A
   - Verify banner appears on Device B within 10 seconds

### Expected Results

✅ **Device A updates immediately**
   - Order status changes to "Ready" instantly
   - UI reflects the change without delay
   - No errors in console

✅ **Device B shows ready banner within 10 seconds**
   - Banner appears automatically (no refresh needed)
   - Appears within polling interval (5-10 seconds)
   - Banner is visible and prominent

✅ **Banner displays correct order number and table**
   - Text format: "Order #[ORDER_ID] is ready for Table [TABLE_NUMBER]"
   - Order number matches the marked order
   - Table number is correct

✅ **Console on Device A:**
   ```
   [KITCHEN] Order status updated: ready
   ```

✅ **Console on Device B:**
   ```
   [SYNC] Loaded 1 new ready order from API
   ```

### Pass/Fail Criteria

- ❌ **FAIL** if banner doesn't appear on Device B
- ❌ **FAIL** if manual refresh is required
- ❌ **FAIL** if sync takes longer than 15 seconds
- ❌ **FAIL** if banner shows incorrect information
- ❌ **FAIL** if console shows polling errors
- ✅ **PASS** if banner syncs automatically within 10 seconds

---

## Test 4: Full End-to-End Flow

### Objective
Verify all three fixes work together in a complete restaurant workflow scenario.

### Steps

1. **Admin assigns Waiter 1 to Tables 1-3 (Kitchen 1)**
   - Open Tables page as admin
   - Assign Waiter 1 to tables 1, 2, 3 in Kitchen 1 section
   - Click "Save Assignments"
   - Verify success message

2. **Admin assigns Waiter 2 to Tables 4-6 (Kitchen 2)**
   - In Kitchen 2 section, assign Waiter 2 to tables 4, 5, 6
   - Click "Save Assignments"
   - Verify success message

3. **Table 1 calls, Waiter 1 accepts, creates order**
   - Open Waiter 1 page (`/waiter/waiter1`)
   - Accept call from Table 1
   - Create order: Add 2x Coffee, 1x Sandwich
   - Submit order
   - Note the order number

4. **Table 5 calls, Waiter 2 accepts, creates order**
   - Open Waiter 2 page (`/waiter/waiter2`)
   - Accept call from Table 5
   - Create order: Add 1x Tea, 2x Pastry
   - Submit order
   - Note the order number

5. **Kitchen 1 sees only Table 1 order**
   - Open Kitchen 1 page (`/kitchen/kitchen1`)
   - Verify Table 1 order is displayed
   - Verify Table 5 order is **NOT** displayed
   - Check order details are correct

6. **Kitchen 2 sees only Table 5 order**
   - Open Kitchen 2 page (`/kitchen/kitchen2`)
   - Verify Table 5 order is displayed
   - Verify Table 1 order is **NOT** displayed
   - Check order details are correct

7. **Kitchen 1 marks order ready on desktop**
   - On desktop browser, in Kitchen 1 page
   - Mark Table 1 order as "Ready"
   - Verify status updates immediately

8. **Kitchen 1 mobile device shows ready banner**
   - On mobile device/second browser, open Kitchen 1 page
   - Wait up to 10 seconds
   - Verify ready banner appears for Table 1 order
   - Verify banner text is correct

9. **Kitchen 2 marks order ready on tablet**
   - On tablet/third browser, in Kitchen 2 page
   - Mark Table 5 order as "Ready"
   - Verify status updates immediately

10. **Kitchen 2 desktop shows ready banner**
    - On desktop/fourth browser, open Kitchen 2 page
    - Wait up to 10 seconds
    - Verify ready banner appears for Table 5 order
    - Verify banner text is correct

### Expected Results

✅ **Complete separation of Kitchen 1 and Kitchen 2 orders**
   - Kitchen 1 shows only orders from Waiter 1 (Tables 1-3)
   - Kitchen 2 shows only orders from Waiter 2 (Tables 4-6)
   - No order duplication between kitchens

✅ **All assignments persist**
   - Assignments remain saved throughout the workflow
   - No need to re-assign during the test
   - Refresh any page and assignments are retained

✅ **Cross-device sync works for both kitchens**
   - Kitchen 1 ready banner syncs between devices
   - Kitchen 2 ready banner syncs between devices
   - Both sync within 10 seconds
   - No manual refresh required

✅ **All console logs appear correctly**
   ```
   [ASSIGNMENT] Saved to kitchen1: waiter1, [1,2,3]
   [ASSIGNMENT] Saved to kitchen2: waiter2, [4,5,6]
   [ORDER] Auto-assigned to kitchen1 based on waiter + table
   [ORDER] Auto-assigned to kitchen2 based on waiter + table
   [KITCHEN] Order status updated: ready
   [SYNC] Loaded 1 new ready order from API
   ```

### Pass/Fail Criteria

- ❌ **FAIL** if any order appears in wrong kitchen
- ❌ **FAIL** if assignments don't persist
- ❌ **FAIL** if cross-device sync doesn't work
- ❌ **FAIL** if any step produces errors
- ✅ **PASS** if entire workflow completes successfully

---

## Troubleshooting Guide

### Issue: Assignments not saving

**Symptoms:**
- Assignments disappear after page refresh
- No success message after clicking "Save Assignments"
- Empty assignment fields after reload

**Diagnostic Steps:**

1. **Check browser console for errors**
   - Press F12 to open developer tools
   - Look for red error messages in Console tab
   - Common errors:
     - `Network Error` - Backend not reachable
     - `400 Bad Request` - Invalid payload format
     - `500 Internal Server Error` - Server-side issue

2. **Verify MongoDB connection in server logs**
   - Check backend terminal/console
   - Look for:
     - `MongoDB connected successfully` (good)
     - `MongoNetworkError` or `Connection refused` (bad)
   - Verify MongoDB is running: `mongosh` or check MongoDB Compass

3. **Check payload format in Network tab**
   - In browser DevTools, go to Network tab
   - Click "Save Assignments" button
   - Find the POST request to `/api/assignments` or similar
   - Click on the request
   - Check "Payload" or "Request" tab
   - Expected format:
     ```json
     {
       "kitchenId": "kitchen1",
       "waiterId": "waiter1",
       "tableIds": [1, 2, 3]
     }
     ```
   - Verify all fields are present and correctly formatted

**Solutions:**
- Restart MongoDB service
- Restart backend server
- Clear browser cache and cookies
- Check MongoDB connection string in backend `.env` file
- Verify API endpoint is correctly defined

---

### Issue: Orders appearing in wrong kitchen

**Symptoms:**
- Order from Kitchen 1 waiter appears in Kitchen 2
- Orders appear in both kitchens
- Orders don't appear in any kitchen

**Diagnostic Steps:**

1. **Verify waiter assignment saved correctly**
   - Go to Tables page
   - Check that waiter-table assignments are correct
   - Refresh page and verify assignments persist
   - Run Test 1 to confirm assignment functionality

2. **Check order.assignedKitchen field in MongoDB**
   - Open MongoDB Compass or mongosh
   - Connect to your database
   - Query the `orders` collection
   - Find the problematic order
   - Check `assignedKitchen` field value:
     ```javascript
     db.orders.find({ tableNumber: 1 })
     // Should show: { assignedKitchen: "kitchen1", ... }
     ```
   - Verify it matches the waiter's assigned kitchen

3. **Verify kitchen page queries with correct parameter**
   - In browser DevTools, go to Network tab
   - Open Kitchen 1 page
   - Find GET request to `/api/orders?kitchen=kitchen1`
   - Verify `kitchen` query parameter is present and correct
   - Check response contains only orders with matching `assignedKitchen`

**Solutions:**
- Re-save waiter assignments from Tables page
- Manually update `assignedKitchen` in database if needed
- Check order creation logic includes kitchen assignment
- Verify kitchen filtering logic in backend API
- Restart backend to reload assignment data

---

### Issue: Ready banner not syncing

**Symptoms:**
- Banner doesn't appear on second device
- Manual refresh required to see banner
- Banner appears after long delay (>15 seconds)

**Diagnostic Steps:**

1. **Check polling interval (should be 5-10 seconds)**
   - Open browser console on Device B
   - Look for repeated log messages like:
     ```
     [POLL] Fetching orders...
     ```
   - Time the interval between messages
   - Should be 5-10 seconds apart

2. **Verify PUT /api/orders/:id completes successfully**
   - On Device A (where you mark ready), open DevTools Network tab
   - Mark order as ready
   - Find PUT request to `/api/orders/[ORDER_ID]`
   - Check status code: should be `200 OK`
   - Check response includes updated order with `status: "ready"`
   - Look for any error responses (400, 500)

3. **Check if OrderContext is refreshing**
   - In Device B console, look for:
     ```
     [SYNC] Loaded 1 new ready order from API
     ```
   - If not appearing, check for:
     - `[ERROR] Failed to fetch orders`
     - Network errors
   - Verify OrderContext provider wraps the Kitchen component

4. **Verify both devices on same network/backend**
   - Check both devices point to same backend URL
   - If using localhost on desktop, mobile might need local IP
   - Example: Change `http://localhost:5000` to `http://192.168.1.100:5000`
   - Ensure no firewall blocking mobile device access

**Solutions:**
- Verify polling is enabled in Kitchen component
- Check `useEffect` cleanup isn't canceling polling
- Increase polling frequency for testing (e.g., 3 seconds)
- Ensure backend websockets/SSE not required (using polling)
- Check CORS settings allow cross-device requests
- Use browser's local network IP instead of localhost
- Verify order status update saves to database
- Check that API returns updated orders in polling requests

---

## Additional Testing Notes

### Console Log Reference

Here are all the console logs you should expect during successful testing:

**Assignment Operations:**
```
[ASSIGNMENT] Loading assignments for kitchen1
[ASSIGNMENT] Loaded: waiter1, tables: [1,2,3]
[ASSIGNMENT] Saving to kitchen1: waiter1, [1,2,3]
[ASSIGNMENT] Save successful
```

**Order Operations:**
```
[ORDER] Creating order for table 1, waiter waiter1
[ORDER] Looking up kitchen assignment...
[ORDER] Auto-assigned to kitchen1 based on waiter + table
[ORDER] Order submitted successfully
```

**Kitchen Status Operations:**
```
[KITCHEN] Order #12345 status updated: ready
[KITCHEN] Broadcasting status update
```

**Polling/Sync Operations:**
```
[POLL] Fetching orders for kitchen1...
[POLL] Received 3 orders
[SYNC] Comparing with existing orders...
[SYNC] Loaded 1 new ready order from API
[SYNC] Displaying ready banner for order #12345, table 1
```

### Testing Best Practices

1. **Test in sequence** - Complete tests 1-4 in order, as later tests depend on earlier setups
2. **Keep console open** - Always have browser DevTools open to monitor logs
3. **Document failures** - Screenshot any errors or unexpected behavior
4. **Test systematically** - Don't skip steps; each verifies a specific fix
5. **Use fresh data** - Clear test orders between test runs if needed
6. **Test cross-browser** - Try Chrome, Firefox, Edge for compatibility
7. **Test mobile** - Verify responsive design and touch interactions

### Performance Benchmarks

- Assignment save: < 500ms
- Order creation: < 1 second
- Order routing: Immediate (< 100ms)
- Cross-device sync: 5-10 seconds (polling interval)
- Page load with assignments: < 2 seconds

### Known Limitations

- Polling-based sync has 5-10 second delay (not real-time WebSocket)
- Requires manual "Save Assignments" click (not auto-save)
- Assignment changes require page refresh on waiter pages
- Maximum recommended: 20 tables per kitchen for performance

---

## Success Criteria Summary

All three critical issues are considered **FIXED** when:

✅ **Issue 1: Waiter Assignment UI**
- Assignments save to MongoDB successfully
- Assignments persist after page refresh
- Assignments load correctly in waiter interface
- No console errors during save/load operations

✅ **Issue 2: Order Routing**
- Orders automatically assigned to correct kitchen
- Kitchen 1 shows only Kitchen 1 orders
- Kitchen 2 shows only Kitchen 2 orders
- No cross-contamination between kitchens
- Routing logic logs correctly in console

✅ **Issue 3: Kitchen Ready Banner**
- Status update appears immediately on source device
- Status syncs to other devices within 10 seconds
- Banner displays correct order and table information
- Polling works consistently across devices
- No manual refresh required

---

## Test Completion Checklist

Use this checklist to track your testing progress:

- [ ] Test 1: Waiter Assignment Save & Load - PASSED
- [ ] Test 2: Order Routing to Correct Kitchen - PASSED
- [ ] Test 3: Kitchen Ready Banner Cross-Device Sync - PASSED
- [ ] Test 4: Full End-to-End Flow - PASSED
- [ ] All console logs appear as expected
- [ ] No errors in browser console
- [ ] No errors in backend server logs
- [ ] MongoDB data verified
- [ ] Cross-browser testing completed
- [ ] Mobile device testing completed
- [ ] Performance benchmarks met

**Date Tested:** _______________  
**Tested By:** _______________  
**Environment:** _______________  
**Result:** PASS / FAIL  

---

## Contact & Support

If you encounter issues not covered in this guide:

1. Check backend server logs for detailed error messages
2. Verify MongoDB is running and accessible
3. Review browser console for client-side errors
4. Check network connectivity between devices
5. Consult the development team with specific error messages and reproduction steps

**Testing guide created for ELOPIA Coffee Restaurant Management System**  
**Version:** 1.0  
**Last Updated:** 2024
