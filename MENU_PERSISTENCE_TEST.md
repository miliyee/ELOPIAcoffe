# Menu Item Persistence - Testing Guide

## What Was Fixed

The menu items now use **proper localStorage initialization** with the context. Items are now persisted using:

1. **Initializer function in useState** - Reads localStorage immediately when component mounts (not after rendering)
2. **useEffect for saving** - Automatically saves to localStorage whenever items change
3. **Shared MenuContext** - MenuManagementPage and MenuPage both use the same context

## Step-by-Step Testing

### Test 1: Verify localStorage is Working

1. **Go to Debug Page**: `http://localhost:5173/debug`
2. **Click "Test localStorage Save"** - Should show alert with saved data
3. **Refresh the page** (Ctrl+R or Cmd+R)
4. **Click "Test localStorage Read"** - Should show the same data (proves localStorage works)
5. **Expected**: Data persists after refresh ✅

### Test 2: Create Menu Items and Verify Persistence

1. **Login** to the app (admin/admin)
2. **Go to Menu Management**: Click "Menu Mgmt" in bottom navigation
3. **Select a category** (e.g., "Hot Drink" ☕)
4. **Click "Add New Item"**
5. **Fill in the form**:
   - Item Name: `Test Espresso`
   - Description: `Strong black coffee`
   - Price: `45`
6. **Click "Save Item"** - Should show "✅ Test Espresso added successfully!"
7. **Verify item appears** in the list below with price `45 ብር`
8. **Open browser console** (F12) and look for logs:
   ```
   [MenuContext] Initialized from localStorage: [...]
   [MenuContext] Adding item: {...}
   [MenuContext] Saving to localStorage: [...]
   ```
9. **Refresh the page** (Ctrl+F5 for hard refresh)
10. **Expected**: Item should still be there! ✅

### Test 3: Multiple Items Across Categories

1. **Add item to Hot Drink**: `Cappuccino` - `50 ብር`
2. **Add item to Ice Drink**: `Iced Coffee` - `40 ብር`
3. **Add item to Food**: `Sandwich` - `120 ብር`
4. **Verify all items display** with correct prices
5. **Click category buttons** to filter:
   - All: Should show 4 items (including Espresso)
   - Hot Drink: Should show 2 items
   - Ice Drink: Should show 1 item
   - Food: Should show 1 item
6. **Hard refresh** (Ctrl+F5)
7. **Expected**: All items still there, filters work correctly ✅

### Test 4: Menu Page Shows Created Items

1. **From Menu Management**, note the items you created
2. **Go to Menu Page**: Navigate to "Menu" or "Browse Menu"
3. **Expected**: Should see all items you created in Menu Management! ✅
4. **Select categories** - Should filter correctly
5. **Refresh the page** - Items should still be there ✅

### Test 5: Delete and Persistence

1. **Go back to Menu Management**
2. **Delete one item** (click 🗑️ Delete button)
3. **Confirm deletion**
4. **Verify item is gone** from the list
5. **Refresh the page** (Ctrl+F5)
6. **Expected**: Item stays deleted (deletion is persisted) ✅

## Troubleshooting

### Items Still Disappearing?

**Check 1: Hard Refresh Your Browser**
```
Windows: Ctrl+F5 or Ctrl+Shift+R
Mac: Cmd+Shift+R
```

This clears the old cached JavaScript. The dev server is running the new code, but your browser might be using old code.

**Check 2: Open Browser Console**
- Press F12 to open Developer Tools
- Go to Console tab
- Look for logs starting with `[MenuContext]`
- Expected logs when adding an item:
  ```
  [MenuContext] Initialized from localStorage: [...]
  [MenuContext] Adding item: {name: "Test", ...}
  [MenuContext] Saving to localStorage: [...]
  ```

If you don't see these logs, the new code hasn't loaded in your browser yet. Do a hard refresh.

**Check 3: Check localStorage Directly**
- In DevTools, go to "Application" tab
- Click "Local Storage"
- Look for entry `restaurant-menu-items`
- Should contain a JSON array of all your items

**Check 4: Test with Debug Page**
- Go to `http://localhost:5173/debug`
- Click "Check Menu Items"
- Should show all your created items

### Items Show in List but Disappear on Refresh?

This means localStorage is being read but not saved. Check:
1. Browser console for errors
2. DevTools > Application > Local Storage
3. Verify `restaurant-menu-items` key exists and has data

## Technical Details

### How It Works Now

**Initialization** (in MenuContext.tsx):
```typescript
const [items, setItems] = useState<MenuItem[]>(() => {
  try {
    const saved = localStorage.getItem('restaurant-menu-items');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.error('Error:', error);
  }
  return [];
});
```

This **immediately** reads from localStorage when state is created (not after render).

**Saving** (useEffect):
```typescript
useEffect(() => {
  localStorage.setItem('restaurant-menu-items', JSON.stringify(items));
}, [items]);
```

Every time items change, automatically save to localStorage.

**Usage** (MenuManagementPage):
```typescript
const { items, addItem, deleteItem } = useMenuContext();

// Add item - automatically saves
addItem({ id, name, price, ... });

// Delete item - automatically saves
deleteItem(itemId);
```

## Files Modified

- `src/contexts/MenuContext.tsx` - Shared menu state with localStorage
- `src/pages/MenuManagementPage.tsx` - Now uses context instead of local state
- `src/pages/MenuPage.tsx` - Now reads from context instead of API
- `src/App.tsx` - Wrapped with MenuProvider

## Expected Behavior

✅ **Create item** → See it immediately  
✅ **Refresh page** → Item still there  
✅ **Add multiple items** → All persist  
✅ **Delete item** → Deletion persists  
✅ **Switch categories** → Filtering works  
✅ **View in MenuPage** → Shows items from Menu Management  

If any of these fail, check the browser console for error messages.
