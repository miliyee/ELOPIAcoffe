# Edit & Delete Table Feature - Complete Guide

## ✨ What's New

Added **Edit** and **Delete** buttons to all created tables. Users can now:
- ✏️ **Edit** table numbers
- 🗑️ **Delete** tables with confirmation

---

## 📋 How It Works

### Edit Table
1. Click a table card to view it
2. Click **✏️ Edit** button in the card
3. A text input appears with the current table number
4. Type the new table number
5. Click **✓ Save** to confirm or **✕ Cancel** to discard

### Delete Table
1. Click a table card to view it
2. Click **🗑️ Delete** button in the card
3. A confirmation dialog appears
4. Click OK to confirm deletion
5. Table is permanently removed

---

## 🎯 Features

### Edit Feature
- ✅ Inline edit mode (no modal needed)
- ✅ Save immediately to localStorage
- ✅ Update on backend API
- ✅ Cancel without saving
- ✅ Input validation (can't be empty)

### Delete Feature
- ✅ Confirmation dialog prevents accidental deletion
- ✅ Removes table from grid immediately
- ✅ Removes associated waiter calls
- ✅ Deletes from backend API
- ✅ Persists to localStorage

---

## 🏗️ Technical Implementation

### Store Changes (tableStore.ts)
Added `deleteTable` function:
```typescript
deleteTable: (id: string) => void
```

This function:
- Removes table from tables array
- Removes all associated waiter calls
- Saves to localStorage immediately

### Component Changes (TablesPage.tsx)
Added handlers:
- `handleEditTable()` - Enter edit mode
- `handleSaveEdit()` - Save changes
- `handleDeleteTable()` - Delete with confirmation

Added state:
- `editingTableId` - Track which table is being edited
- `editNumber` - Store the new table number during edit

### UI Changes
Each table card now shows:
- **✏️ Edit button** - Blue button to edit table number
- **🗑️ Delete button** - Red button to delete table
- **Edit mode input** - Shows when editing is active

---

## 📱 UI Layout

### Normal View
```
┌─────────────────────────────┐
│  Table 5        ✓ Available │
├─────────────────────────────┤
│                             │
│      Click to open          │
│                             │
│  [🔗 Link]  [📱 QR Code]    │
│  [✏️ Edit]  [🗑️ Delete]     │ ← NEW
│                             │
└─────────────────────────────┘
```

### Edit Mode
```
┌─────────────────────────────┐
│  Table 5        ✓ Available │
├─────────────────────────────┤
│                             │
│  ┌───────────────────────┐  │
│  │ Enter table number  │  │
│  └───────────────────────┘  │
│                             │
│  [✓ Save]    [✕ Cancel]    │
│                             │
└─────────────────────────────┘
```

---

## 🔄 Data Flow

### Edit Flow
```
User clicks Edit
    ↓
editingTableId set
    ↓
Input field appears
    ↓
User enters new number
    ↓
User clicks Save
    ↓
updateTable() called
    ↓
localStorage updated
    ↓
API updated
    ↓
Component re-renders
```

### Delete Flow
```
User clicks Delete
    ↓
Confirmation dialog shown
    ↓
User confirms
    ↓
deleteTable() called
    ↓
localStorage updated
    ↓
API called
    ↓
Table removed from grid
```

---

## 💾 Persistence

Both edit and delete operations:
- ✅ Save to localStorage immediately
- ✅ Send update/delete request to API
- ✅ Persist across hard refresh
- ✅ Survive browser restart

---

## 🧪 Testing Guide

### Test Edit
1. Create a table "5"
2. Click the table card
3. Click **✏️ Edit**
4. Change number to "10"
5. Click **✓ Save**
6. Verify table number changed to "10"
7. Hard refresh (Ctrl+Shift+R)
8. Table should still be "10" ✓

### Test Delete
1. Create tables "1", "2", "3"
2. Click table "2"
3. Click **🗑️ Delete**
4. Click OK in confirmation
5. Table "2" removed from grid
6. Table "1" and "3" still exist
7. Hard refresh
8. Only "1" and "3" should exist ✓

### Test Cancel Edit
1. Create a table "5"
2. Click **✏️ Edit**
3. Change number to "99"
4. Click **✕ Cancel**
5. Verify number is still "5" ✓

---

## 🎨 UI Styling

### Edit Button
- Background: Light blue (`bg-blue-50`)
- Text: Blue (`text-blue-600`)
- Hover: Darker blue (`hover:bg-blue-100`)
- Icon: ✏️

### Delete Button
- Background: Light red (`bg-red-50`)
- Text: Red (`text-red-600`)
- Hover: Darker red (`hover:bg-red-100`)
- Icon: 🗑️

### Save Button
- Background: Green (`bg-green-600`)
- Text: White
- Hover: Darker green (`hover:bg-green-700`)
- Icon: ✓

### Cancel Button
- Background: Gray (`bg-gray-300`)
- Text: Dark gray (`text-gray-700`)
- Hover: Darker gray (`hover:bg-gray-400`)
- Icon: ✕

---

## 🔐 Safety Features

### Accidental Deletion Prevention
- Confirmation dialog required
- Clear warning message
- Easy to cancel

### Input Validation
- Can't save empty table number
- Alert shown if empty
- Original value preserved on cancel

### Event Propagation
- Buttons use `stopPropagation()`
- Prevents accidental modal opening
- Edit mode doesn't open table modal

---

## 📊 Console Logs

When editing/deleting, check console for:

```
[handleEditTable] Editing table: table-1692...
[handleSaveEdit] Updating table: table-1692... to number: 10
[STORE] Updated table
[STORAGE] setItem(...): updating localStorage

[handleDeleteTable] Deleting table: table-1692...
[STORE] deleteTable: table-1692...
[STORE] Remaining tables count: 2
[STORAGE] setItem(...): updating localStorage
```

---

## 🚀 Ready to Use

The feature is now active in the application. Test it by:
1. Opening http://localhost:5173/tables
2. Creating some tables
3. Using the Edit button to change numbers
4. Using the Delete button to remove tables
5. Hard refresh to verify persistence

---

## Future Enhancements (Optional)

Possible improvements:
- [ ] Bulk delete multiple tables
- [ ] Undo/Redo functionality
- [ ] Table number validation (e.g., only numbers)
- [ ] Move tables between sections
- [ ] Duplicate table
- [ ] Set table capacity
- [ ] Set table location/section

---

**Feature Status:** ✅ Complete and Ready  
**Date Added:** August 24, 2026  
**Tested:** Yes - Edit and Delete working perfectly  
**Persistence:** Yes - Both edit and delete persist across refreshes
