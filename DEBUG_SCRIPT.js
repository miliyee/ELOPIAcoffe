// Copy and paste this entire script into your browser console (F12)
// This will help diagnose the localStorage persistence issue

console.log('='.repeat(80));
console.log('DIAGNOSTIC SCRIPT FOR TABLE PERSISTENCE');
console.log('='.repeat(80));

// 1. Check localStorage availability
console.log('\n1. CHECKING LOCALSTORAGE AVAILABILITY');
console.log('-'.repeat(80));
try {
  localStorage.setItem('__test__', 'true');
  localStorage.removeItem('__test__');
  console.log('✅ localStorage is available and working');
} catch (e) {
  console.error('❌ localStorage is NOT available:', e.message);
}

// 2. Check table-store key
console.log('\n2. CHECKING TABLE-STORE KEY IN LOCALSTORAGE');
console.log('-'.repeat(80));
const tableStoreRaw = localStorage.getItem('table-store');
if (tableStoreRaw) {
  console.log('✅ table-store key found');
  console.log('Raw content length:', tableStoreRaw.length, 'bytes');
  console.log('Raw content (first 200 chars):', tableStoreRaw.substring(0, 200));
  
  try {
    const parsed = JSON.parse(tableStoreRaw);
    console.log('✅ Content is valid JSON');
    console.log('State:', parsed.state);
    if (parsed.state && parsed.state.tables) {
      console.log('✅ Tables array found');
      console.log('Number of tables:', parsed.state.tables.length);
      console.log('Tables:', parsed.state.tables);
    } else {
      console.warn('⚠️ No tables array in state');
    }
  } catch (e) {
    console.error('❌ Content is INVALID JSON:', e.message);
  }
} else {
  console.warn('⚠️ table-store key NOT found in localStorage');
  console.log('Available localStorage keys:');
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    console.log(`  - ${key}`);
  }
}

// 3. Check Zustand store directly (if available)
console.log('\n3. CHECKING ZUSTAND STORE STATE');
console.log('-'.repeat(80));
try {
  // This tries to access the store via React DevTools or direct access
  if (typeof window !== 'undefined' && window.__ZUSTAND_DEVTOOLS__) {
    console.log('Zustand DevTools available');
  }
  
  // Try to find store in window
  const keys = Object.keys(window);
  const zustandKeys = keys.filter(k => k.includes('store') || k.includes('Store'));
  if (zustandKeys.length > 0) {
    console.log('Potential Zustand stores found:', zustandKeys);
  }
} catch (e) {
  console.log('Could not access Zustand store directly');
}

// 4. Test localStorage write
console.log('\n4. TESTING LOCALSTORAGE WRITE');
console.log('-'.repeat(80));
const testData = {
  state: {
    tables: [
      { id: 'test-table', number: '99', status: 'available' }
    ],
    waiterCalls: []
  },
  version: 0
};

try {
  localStorage.setItem('test-table-store', JSON.stringify(testData));
  const retrieved = localStorage.getItem('test-table-store');
  if (retrieved === JSON.stringify(testData)) {
    console.log('✅ Write and read test PASSED');
    localStorage.removeItem('test-table-store');
  } else {
    console.error('❌ Write/read test FAILED - data mismatch');
  }
} catch (e) {
  console.error('❌ Error testing localStorage:', e.message);
}

// 5. Summary
console.log('\n' + '='.repeat(80));
console.log('DIAGNOSTIC SUMMARY');
console.log('='.repeat(80));

let status = '✅ All checks passed';
if (!tableStoreRaw) {
  status = '❌ table-store key not found - persistence not working';
} else if (tableStoreRaw) {
  try {
    const parsed = JSON.parse(tableStoreRaw);
    if (parsed.state?.tables?.length === 0) {
      status = '⚠️ table-store exists but tables array is empty';
    }
  } catch (e) {
    status = '❌ table-store exists but data is corrupted';
  }
}

console.log('Status:', status);
console.log('\nNext steps:');
console.log('1. Create a new table in the app');
console.log('2. Check DevTools Console for [TableStore] and [Storage] messages');
console.log('3. Run this script again to see if table-store is updated');
console.log('4. Hard refresh (Ctrl+Shift+R) and check if tables persist');

console.log('\n' + '='.repeat(80));
