import { create } from 'zustand';

export interface Table {
  id: string;
  number: string;
  status: 'available' | 'occupied' | 'call-pending' | 'call-accepted';
  callTime?: string;
  acceptedTime?: string;
  assignedWaiterId?: string;
}

export interface WaiterCall {
  id: string;
  tableId: string;
  tableNumber: string;
  assignedWaiterId?: string;
  status: 'pending' | 'accepted' | 'completed';
  timestamp: string;
  acceptedAt?: string;
}

interface TableStore {
  tables: Table[];
  waiterCalls: WaiterCall[];
  addTable: (table: Table) => void;
  updateTable: (id: string, updates: Partial<Table>) => void;
  deleteTable: (id: string) => void;
  callWaiter: (tableId: string, waiterId?: string) => void;
  acceptCall: (callId: string, waiterId?: string) => void;
  completeCall: (callId: string) => void;
  assignTableToWaiter: (tableId: string, waiterId: string) => void;
  loadFromStorage: () => void;
  syncWaiterCallsFromAPI: (calls: WaiterCall[]) => void;
  syncTablesFromAPI: (tables: Table[]) => void;
  deleteCallFromAPI: (callId: string) => Promise<void>;
  updateCallInAPI: (callId: string, updates: Partial<WaiterCall>) => Promise<void>;
}

console.log('[STORE] Initializing Table Store...');

// Manual localStorage wrapper
const storage = {
  getItem: (key: string) => {
    try {
      if (typeof window === 'undefined') return null;
      const value = window.localStorage.getItem(key);
      console.log(`[STORAGE] getItem("${key}"):`, value ? value.substring(0, 50) + '...' : 'null');
      return value;
    } catch (e) {
      console.error(`[STORAGE] Error reading:`, e);
      return null;
    }
  },
  setItem: (key: string, value: string) => {
    try {
      if (typeof window === 'undefined') return;
      console.log(`[STORAGE] setItem("${key}"): ${value.length} bytes`);
      window.localStorage.setItem(key, value);
      console.log(`[STORAGE] ✅ Data saved successfully`);
    } catch (e) {
      console.error(`[STORAGE] Error writing:`, e);
    }
  },
};

export const useTableStore = create<TableStore>((set, get) => {
  return {
    tables: [],
    waiterCalls: [],

    addTable: (table: Table) =>
      set((state) => {
        console.log('[STORE] addTable:', table);
        const newState = {
          tables: [...state.tables, table],
          waiterCalls: state.waiterCalls,
        };
        console.log('[STORE] New tables count:', newState.tables.length);
        // Save immediately to localStorage
        storage.setItem('restaurant-tables', JSON.stringify(newState));
        return newState;
      }),

    updateTable: (id: string, updates: Partial<Table>) =>
      set((state) => {
        const newState = {
          tables: state.tables.map((t) => (t.id === id ? { ...t, ...updates } : t)),
          waiterCalls: state.waiterCalls,
        };
        storage.setItem('restaurant-tables', JSON.stringify(newState));
        return newState;
      }),

    deleteTable: (id: string) =>
      set((state) => {
        console.log('[STORE] deleteTable:', id);
        const newState = {
          tables: state.tables.filter((t) => t.id !== id),
          waiterCalls: state.waiterCalls.filter((c) => c.tableId !== id),
        };
        console.log('[STORE] Remaining tables count:', newState.tables.length);
        storage.setItem('restaurant-tables', JSON.stringify(newState));
        return newState;
      }),

    callWaiter: (tableId: string, waiterId?: string) =>
      set((state) => {
        const table = state.tables.find((t) => t.id === tableId);
        if (!table) return state;

        // If no specific waiter, leave unassigned (shows to all waiters)
        // If specific waiter provided, assign to that waiter only

        const newCall: WaiterCall = {
          id: `call-${Date.now()}`,
          tableId,
          tableNumber: table.number,
          status: 'pending',
          timestamp: new Date().toLocaleTimeString(),
          assignedWaiterId: waiterId, // undefined if not specified (shows to all)
        };

        const newState = {
          waiterCalls: [...state.waiterCalls, newCall],
          tables: state.tables.map((t) =>
            t.id === tableId
              ? {
                  ...t,
                  status: 'call-pending' as const,
                  callTime: newCall.timestamp,
                }
              : t
          ),
        };
        storage.setItem('restaurant-tables', JSON.stringify(newState));
        
        // AGGRESSIVE FIX: Send call to API so polling can sync it
        console.log('[STORE] 📞 SENDING CALL TO API:', newCall.id);
        fetch('http://localhost:3001/api/waiter-calls', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newCall),
        }).then(res => {
          if (res.ok) {
            console.log('[STORE] 🟢 CALL SENT TO API:', newCall.id);
          } else {
            console.error('[STORE] 🔴 FAILED TO SEND CALL TO API:', res.status);
          }
        }).catch(err => {
          console.error('[STORE] 🔴 ERROR SENDING CALL TO API:', err);
        });
        
        return newState;
      }),

    acceptCall: (callId: string, waiterId?: string) =>
      set((state) => {
        const call = state.waiterCalls.find((c) => c.id === callId);
        if (!call) {
          console.error('[STORE] ❌ acceptCall: Call not found:', callId);
          return state;
        }

        console.log('[STORE] 🔴🔴🔴 ACCEPTING CALL:', callId);
        console.log('[STORE] 🔍 Call data:', call);
        console.log('[STORE] 🔍 acceptCall: call.tableId =', call.tableId);
        console.log('[STORE] 🔍 acceptCall: current tables count:', state.tables.length);
        console.log('[STORE] 🔍 acceptCall: current tables:', state.tables.map(t => ({ id: t.id, number: t.number, status: t.status })));

        const acceptedTime = new Date().toLocaleTimeString();

        const newState = {
          waiterCalls: state.waiterCalls.map((c) =>
            c.id === callId 
              ? { 
                  ...c, 
                  status: 'accepted' as const, 
                  acceptedAt: acceptedTime,
                  assignedWaiterId: waiterId || c.assignedWaiterId
                } 
              : c
          ),
          tables: state.tables.map((t) => {
            if (t.id === call.tableId) {
              console.log('[STORE] ✅✅✅ FOUND AND UPDATING TABLE:', t.id, 'old status:', t.status, '→ NEW status: call-accepted');
              return {
                ...t,
                status: 'call-accepted' as const,
                acceptedTime: acceptedTime,
              };
            }
            return t;
          }),
        };
        
        console.log('[STORE] 🔴 VERIFICATION - NEW STATE tables:', newState.tables.map(t => ({ id: t.id, number: t.number, status: t.status })));
        console.log('[STORE] 🔴 Did table get updated?', newState.tables.find(t => t.id === call.tableId)?.status === 'call-accepted' ? 'YES ✅' : 'NO ❌');
        
        storage.setItem('restaurant-tables', JSON.stringify(newState));
        
        // 🚨 ULTRA AGGRESSIVE: Update in API IMMEDIATELY and WAIT for confirmation
        console.log('[STORE] 🔴🔴🔴 IMMEDIATELY UPDATING CALL IN API:', callId);
        (async () => {
          try {
            const callResponse = await fetch(`http://localhost:3001/api/waiter-calls/${callId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'accepted', acceptedAt: acceptedTime }),
            });
            
            if (callResponse.ok) {
              const result = await callResponse.json();
              console.log('[STORE] 🟢🟢🟢 CALL UPDATED IN API SUCCESSFULLY:', result);
            } else {
              console.error('[STORE] 🔴 API RESPONSE ERROR:', callResponse.status, await callResponse.text());
            }
          } catch (err) {
            console.error('[STORE] 🔴🔴🔴 API UPDATE FAILED:', err);
          }
          
          // Also update table status in API
          try {
            console.log('[STORE] 🔴 UPDATING TABLE IN API:', call.tableId);
            const tableResponse = await fetch(`http://localhost:3001/api/tables/${call.tableId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'call-accepted', acceptedTime: acceptedTime }),
            });
            
            if (tableResponse.ok) {
              const result = await tableResponse.json();
              console.log('[STORE] 🟢🟢🟢 TABLE UPDATED IN API SUCCESSFULLY:', result);
            } else {
              console.error('[STORE] 🔴 TABLE API ERROR:', tableResponse.status, await tableResponse.text());
            }
          } catch (err) {
            console.error('[STORE] 🔴🔴🔴 TABLE API UPDATE FAILED:', err);
          }
        })();
        
        return newState;
      }),

    completeCall: (callId: string) =>
      set((state) => {
        const call = state.waiterCalls.find((c) => c.id === callId);
        if (!call) {
          console.log('[STORE] ⚠️ completeCall called for non-existent call:', callId);
          return state;
        }

        const newState = {
          waiterCalls: state.waiterCalls.filter((c) => c.id !== callId),
          tables: state.tables.map((t) =>
            t.id === call.tableId
              ? {
                  ...t,
                  status: 'available' as const,
                  callTime: undefined,
                  acceptedTime: undefined,
                }
              : t
          ),
        };
        console.log('[STORE] ✅ Removed call from local store:', callId);
        storage.setItem('restaurant-tables', JSON.stringify(newState));
        return newState;
      }),

    assignTableToWaiter: (tableId: string, waiterId: string) =>
      set((state) => {
        const newState = {
          tables: state.tables.map((t) =>
            t.id === tableId ? { ...t, assignedWaiterId: waiterId } : t
          ),
          waiterCalls: state.waiterCalls,
        };
        storage.setItem('restaurant-tables', JSON.stringify(newState));
        return newState;
      }),

    loadFromStorage: () => {
      console.log('[STORE] loadFromStorage called');
      const data = storage.getItem('restaurant-tables');
      if (data) {
        try {
          const parsed = JSON.parse(data);
          console.log('[STORE] ✅ Loaded from storage. Tables:', parsed.tables?.length || 0);
          
          // Clean up: Remove old pending calls (from previous sessions)
          // Keep only tables and clear all old calls - they'll be synced from API fresh
          const cleanTables = (parsed.tables || []).map(table => ({
            ...table,
            status: 'available', // Reset all tables to available on fresh load
            callTime: undefined,
            acceptedTime: undefined,
          }));
          
          console.log('[STORE] 🧹 Reset tables to available on load');
          
          set({
            tables: cleanTables,
            waiterCalls: [], // Clear all old calls - sync fresh from API
          });
        } catch (e) {
          console.error('[STORE] Error parsing storage:', e);
        }
      } else {
        console.log('[STORE] No data in storage');
      }
    },

    syncWaiterCallsFromAPI: (calls: WaiterCall[]) =>
      set((state) => {
        console.log('[STORE] 🔄 Syncing waiter calls from API:', calls.length, 'calls');
        
        // AGGRESSIVE FIX: Merge API data with local state intelligently
        // Don't replace accepted calls with pending ones from API
        const merged: WaiterCall[] = calls.map(apiCall => {
          const localCall = state.waiterCalls.find(c => c.id === apiCall.id);
          
          // If we have a local copy and it's accepted, keep it accepted
          if (localCall && localCall.status === 'accepted' && apiCall.status === 'pending') {
            console.log('[STORE] 🛡️ PROTECTING accepted call from API override:', apiCall.id);
            return { ...apiCall, status: 'accepted' as const, acceptedAt: localCall.acceptedAt };
          }
          
          return apiCall;
        });
        
        // Also add any new calls from API that we don't have locally
        const newCallsFromAPI = calls.filter(apiCall => 
          !state.waiterCalls.find(c => c.id === apiCall.id)
        );
        if (newCallsFromAPI.length > 0) {
          console.log('[STORE] 🆕 Found', newCallsFromAPI.length, 'new calls from API');
          merged.push(...newCallsFromAPI);
        }
        
        return {
          waiterCalls: merged,
          tables: state.tables,
        };
      }),
    
    // NEW: Sync table data from API (all fields, not just status)
    syncTablesFromAPI: (tables: Table[]) =>
      set((state) => {
        console.log('[STORE] 🔄🔄🔄 SYNCING TABLES FROM API:', tables.length, 'tables');
        console.log('[STORE] 🔍 Tables from API:', tables.map(t => ({ id: t.id, number: t.number, status: t.status })));
        
        // Merge API tables with local tables - API is source of truth for everything except local-only operations
        const updated = state.tables.map(localTable => {
          const apiTable = tables.find(t => t.id === localTable.id);
          if (apiTable) {
            // If data changed, update from API (API is source of truth)
            if (JSON.stringify(apiTable) !== JSON.stringify(localTable)) {
              console.log('[STORE] 📝📝📝 TABLE DATA CHANGED:', localTable.id, 
                'number:', localTable.number, '→', apiTable.number,
                'status:', localTable.status, '→', apiTable.status);
              return { ...localTable, ...apiTable };
            }
          }
          return localTable;
        });
        
        // Add any new tables from API that don't exist locally
        const newTables = tables.filter(apiTable => 
          !state.tables.find(t => t.id === apiTable.id)
        );
        if (newTables.length > 0) {
          console.log('[STORE] 🆕 Adding', newTables.length, 'new tables from API');
          updated.push(...newTables);
        }
        
        console.log('[STORE] 🔍 Updated local tables:', updated.map(t => ({ id: t.id, number: t.number, status: t.status })));
        
        const newState = {
          waiterCalls: state.waiterCalls,
          tables: updated,
        };
        
        // Save updated state to localStorage
        storage.setItem('restaurant-tables', JSON.stringify(newState));
        
        return newState;
      }),

    deleteCallFromAPI: async (callId: string) => {
      try {
        console.log('[STORE] 🗑️ Deleting call from API:', callId);
        const response = await fetch(`http://localhost:3001/api/waiter-calls/${callId}`, {
          method: 'DELETE',
        });
        if (response.ok) {
          console.log('[STORE] ✅ Call deleted from API:', callId);
        } else if (response.status === 404) {
          console.log('[STORE] ⚠️ Call not found (404):', callId);
        } else {
          console.error('[STORE] ❌ Failed to delete call from API:', response.status);
        }
      } catch (err) {
        console.error('[STORE] ❌ Error deleting call from API:', err);
      }
    },

    updateCallInAPI: async (callId: string, updates: Partial<WaiterCall>) => {
      try {
        console.log('[STORE] 🔄 Updating call in API:', callId, updates);
        const response = await fetch(`http://localhost:3001/api/waiter-calls/${callId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates),
        });
        if (response.ok) {
          console.log('[STORE] ✅ Call updated in API');
        } else {
          console.error('[STORE] ❌ Failed to update call in API');
        }
      } catch (err) {
        console.error('[STORE] ❌ Error updating call in API:', err);
      }
    },
  };
});

// Load data when app starts
console.log('[STORE] Loading initial data from localStorage...');
useTableStore.getState().loadFromStorage();

// AGGRESSIVE: On app startup, clean up stale calls from old tests
// Keep only calls from the last 5 minutes
const cleanupStaleData = () => {
  const now = Date.now();
  const fiveMinutesAgo = now - (5 * 60 * 1000);
  
  const state = useTableStore.getState();
  if (state.waiterCalls.length > 0) {
    console.log('[STORE] Cleaning up stale calls...');
    console.log('[STORE] Before cleanup:', state.waiterCalls.length, 'calls');
    
    // Filter out very old calls
    const freshCalls = state.waiterCalls.filter(call => {
      const callTime = parseInt(call.id.split('-')[1], 10);
      return callTime > fiveMinutesAgo;
    });
    
    console.log('[STORE] After cleanup:', freshCalls.length, 'calls');
    
    if (freshCalls.length !== state.waiterCalls.length) {
      useTableStore.setState({ waiterCalls: freshCalls });
      console.log('[STORE] ✅ Removed', state.waiterCalls.length - freshCalls.length, 'stale calls');
    }
  }
};

cleanupStaleData();
