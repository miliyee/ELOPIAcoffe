import { API_ENDPOINTS } from '../config/api';
import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

export interface Setting {
  key: string;
  value: any;
  category: 'general' | 'payment' | 'notification' | 'kitchen' | 'menu' | 'system';
  dataType: 'string' | 'number' | 'boolean' | 'json';
  description?: string;
  isPublic: boolean;
  updatedBy?: string;
  updatedAt: Date;
  createdAt: Date;
}

interface SettingsContextType {
  settings: Setting[];
  loading: boolean;
  getSetting: (key: string) => Setting | undefined;
  getSettingValue: (key: string, defaultValue?: any) => any;
  updateSetting: (key: string, value: any, updatedBy?: string) => Promise<void>;
  createSetting: (setting: Omit<Setting, 'createdAt' | 'updatedAt'>) => Promise<void>;
  getSettingsByCategory: (category: string) => Setting[];
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Fetch settings from MongoDB API
  const fetchSettings = async () => {
    try {
      console.log('🔥 [SettingsContext] Fetching settings from API');
      const response = await axios.get(API_ENDPOINTS.settings);
      
      if (response.data.success) {
        const fetchedSettings = response.data.data || [];
        // Convert date strings to Date objects
        const settingsWithDates = fetchedSettings.map((s: any) => ({
          ...s,
          createdAt: new Date(s.createdAt),
          updatedAt: new Date(s.updatedAt),
        }));
        console.log('✅ [SettingsContext] Loaded from MongoDB:', settingsWithDates.length, 'settings');
        setSettings(settingsWithDates);
      }
    } catch (error) {
      console.error('❌ [SettingsContext] Error fetching settings:', error);
      setSettings([]);
    } finally {
      setLoading(false);
    }
  };

  // Load on mount + poll for updates every 30 seconds (settings change less frequently)
  useEffect(() => {
    console.log('🚀 [SettingsContext] Component mounted - fetching from API');
    fetchSettings();
    
    const interval = setInterval(fetchSettings, 30000);
    return () => clearInterval(interval);
  }, []);

  const getSetting = (key: string): Setting | undefined => {
    return settings.find((s) => s.key === key);
  };

  const getSettingValue = (key: string, defaultValue: any = null): any => {
    const setting = getSetting(key);
    return setting ? setting.value : defaultValue;
  };

  const updateSetting = async (key: string, value: any, updatedBy?: string) => {
    try {
      console.log('🔥 [SettingsContext] Updating setting via API:', key, value);
      const response = await axios.put(API_ENDPOINTS.settingByKey(key), {
        value,
        updatedBy,
      });
      
      if (response.data.success) {
        console.log('✅ [SettingsContext] Setting updated, refreshing...');
        await fetchSettings();
      }
    } catch (error) {
      console.error('❌ [SettingsContext] Error updating setting:', error);
      alert('Failed to update setting. Please check your connection.');
    }
  };

  const createSetting = async (setting: Omit<Setting, 'createdAt' | 'updatedAt'>) => {
    try {
      console.log('🔥 [SettingsContext] Creating setting via API:', setting);
      const response = await axios.post(API_ENDPOINTS.settings, setting);
      
      if (response.data.success) {
        console.log('✅ [SettingsContext] Setting created, refreshing...');
        await fetchSettings();
      }
    } catch (error) {
      console.error('❌ [SettingsContext] Error creating setting:', error);
      alert('Failed to create setting. Please check your connection.');
    }
  };

  const getSettingsByCategory = (category: string): Setting[] => {
    return settings.filter((s) => s.category === category);
  };

  const value: SettingsContextType = {
    settings,
    loading,
    getSetting,
    getSettingValue,
    updateSetting,
    createSetting,
    getSettingsByCategory,
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettingsContext = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettingsContext must be used within a SettingsProvider');
  }
  return context;
};
