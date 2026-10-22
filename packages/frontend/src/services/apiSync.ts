// API Sync Service - Ultra Aggressive
// This service ensures ALL data goes through the API, not localStorage

import { API_ENDPOINTS } from '../config/api';

class ApiSyncService {
  private syncInterval: number = 3000; // 3 seconds
  private intervalId: NodeJS.Timeout | null = null;

  // Start auto-sync
  startSync(callback: () => void) {
    console.log('🔄 [API Sync] Starting auto-sync every', this.syncInterval, 'ms');
    
    // Sync immediately
    callback();
    
    // Then sync every interval
    this.intervalId = setInterval(callback, this.syncInterval);
  }

  // Stop auto-sync
  stopSync() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('⏸️  [API Sync] Stopped auto-sync');
    }
  }

  // Fetch all tables
  async fetchTables() {
    try {
      const response = await fetch(API_ENDPOINTS.tables);
      if (!response.ok) throw new Error('Failed to fetch tables');
      const data = await response.json();
      return Array.isArray(data.data) ? data.data : [];
    } catch (error) {
      console.error('❌ [API Sync] Error fetching tables:', error);
      return [];
    }
  }

  // Fetch all menu items
  async fetchMenuItems() {
    try {
      const response = await fetch(API_ENDPOINTS.menuItems);
      if (!response.ok) throw new Error('Failed to fetch menu items');
      const data = await response.json();
      return Array.isArray(data.data) ? data.data : [];
    } catch (error) {
      console.error('❌ [API Sync] Error fetching menu items:', error);
      return [];
    }
  }

  // Fetch all orders
  async fetchOrders() {
    try {
      const response = await fetch(API_ENDPOINTS.orders);
      if (!response.ok) throw new Error('Failed to fetch orders');
      const data = await response.json();
      return Array.isArray(data.data) ? data.data : [];
    } catch (error) {
      console.error('❌ [API Sync] Error fetching orders:', error);
      return [];
    }
  }

  // Fetch waiter calls
  async fetchWaiterCalls() {
    try {
      const response = await fetch(API_ENDPOINTS.waiterCalls);
      if (!response.ok) throw new Error('Failed to fetch waiter calls');
      const data = await response.json();
      return Array.isArray(data.data) ? data.data : [];
    } catch (error) {
      console.error('❌ [API Sync] Error fetching waiter calls:', error);
      return [];
    }
  }

  // Save table
  async saveTable(table: any) {
    try {
      const response = await fetch(API_ENDPOINTS.tables, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(table),
      });
      if (!response.ok) throw new Error('Failed to save table');
      return await response.json();
    } catch (error) {
      console.error('❌ [API Sync] Error saving table:', error);
      throw error;
    }
  }

  // Update table
  async updateTable(tableId: string, updates: any) {
    try {
      const response = await fetch(API_ENDPOINTS.tableById(tableId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error('Failed to update table');
      return await response.json();
    } catch (error) {
      console.error('❌ [API Sync] Error updating table:', error);
      throw error;
    }
  }

  // Delete table
  async deleteTable(tableId: string) {
    try {
      const response = await fetch(API_ENDPOINTS.tableById(tableId), {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete table');
      return true;
    } catch (error) {
      console.error('❌ [API Sync] Error deleting table:', error);
      throw error;
    }
  }

  // Save menu item
  async saveMenuItem(item: any) {
    try {
      const response = await fetch(API_ENDPOINTS.menuItems, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      if (!response.ok) throw new Error('Failed to save menu item');
      return await response.json();
    } catch (error) {
      console.error('❌ [API Sync] Error saving menu item:', error);
      throw error;
    }
  }

  // Update menu item
  async updateMenuItem(itemId: string, updates: any) {
    try {
      const response = await fetch(API_ENDPOINTS.menuItemById(itemId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error('Failed to update menu item');
      return await response.json();
    } catch (error) {
      console.error('❌ [API Sync] Error updating menu item:', error);
      throw error;
    }
  }

  // Delete menu item
  async deleteMenuItem(itemId: string) {
    try {
      const response = await fetch(API_ENDPOINTS.menuItemById(itemId), {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete menu item');
      return true;
    } catch (error) {
      console.error('❌ [API Sync] Error deleting menu item:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const apiSync = new ApiSyncService();
