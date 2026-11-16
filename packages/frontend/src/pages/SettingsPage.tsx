import React, { useState } from 'react';
import { useSettingsContext } from '../contexts/SettingsContext';
import { ElopiaLogo } from '../components/ElopiaLogo';
import clsx from 'clsx';

const SettingsPage: React.FC = () => {
  const { settings, loading, updateSetting, createSetting, getSettingsByCategory } = useSettingsContext();
  const [activeCategory, setActiveCategory] = useState<string>('general');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<any>('');

  const categories = [
    { key: 'general', label: 'General', icon: '⚙️' },
    { key: 'payment', label: 'Payment', icon: '💳' },
    { key: 'notification', label: 'Notifications', icon: '🔔' },
    { key: 'kitchen', label: 'Kitchen', icon: '🍳' },
    { key: 'menu', label: 'Menu', icon: '📋' },
    { key: 'system', label: 'System', icon: '🖥️' },
  ];

  const categorySettings = getSettingsByCategory(activeCategory);

  const handleEdit = (setting: any) => {
    setEditingKey(setting.key);
    setEditValue(setting.value);
  };

  const handleSave = async (key: string) => {
    await updateSetting(key, editValue, 'admin'); // TODO: Get from auth context
    setEditingKey(null);
    setEditValue('');
  };

  const handleCancel = () => {
    setEditingKey(null);
    setEditValue('');
  };

  const renderValue = (setting: any) => {
    if (editingKey === setting.key) {
      if (setting.dataType === 'boolean') {
        return (
          <select
            value={editValue.toString()}
            onChange={(e) => setEditValue(e.target.value === 'true')}
            className="w-full px-3 py-2 border-2 border-orange-300 rounded-lg focus:outline-none focus:border-orange-500"
          >
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        );
      } else if (setting.dataType === 'number') {
        return (
          <input
            type="number"
            value={editValue}
            onChange={(e) => setEditValue(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2 border-2 border-orange-300 rounded-lg focus:outline-none focus:border-orange-500"
          />
        );
      } else {
        return (
          <input
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="w-full px-3 py-2 border-2 border-orange-300 rounded-lg focus:outline-none focus:border-orange-500"
          />
        );
      }
    }

    if (setting.dataType === 'boolean') {
      return (
        <span className={clsx(
          'px-3 py-1 rounded-lg text-sm font-bold',
          setting.value ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
        )}>
          {setting.value ? 'Yes' : 'No'}
        </span>
      );
    }
    return <span className="text-gray-900 font-medium">{String(setting.value)}</span>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50 to-slate-50 pb-24">
      <div className="max-w-7xl mx-auto px-4 py-4 lg:px-6 lg:py-6">
        
        {/* HEADER */}
        <div className="mb-4 lg:mb-6">
          <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100 lg:p-5 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex-shrink-0">
                <ElopiaLogo size="md" showGlow />
              </div>
              <div className="flex-1 text-center">
                <h1 className="text-xl font-black bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent lg:text-3xl">
                  System Settings
                </h1>
                <p className="text-xs text-gray-600 font-medium lg:text-sm">ELOPIA Coffee - Configuration</p>
              </div>
              <div className="p-2.5 bg-gradient-to-br from-orange-600 to-orange-700 rounded-xl lg:p-3 shadow-lg flex-shrink-0">
                <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* CATEGORY TABS */}
        <div className="mb-5 lg:mb-6 overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {categories.map((cat) => (
              <button
                key={cat.key}
                onClick={() => setActiveCategory(cat.key)}
                className={clsx(
                  'px-4 py-3 rounded-xl font-bold text-sm transition-all shadow-md lg:px-6 lg:py-3 lg:text-base',
                  activeCategory === cat.key
                    ? 'bg-gradient-to-r from-orange-600 to-orange-700 text-white'
                    : 'bg-white text-gray-700 hover:bg-orange-50'
                )}
              >
                <span className="mr-2">{cat.icon}</span>
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* SETTINGS LIST */}
        <div className="bg-white rounded-xl border-2 border-gray-200 shadow-lg overflow-hidden lg:rounded-2xl">
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-5 py-4 border-b-2 border-gray-200 lg:px-6 lg:py-4">
            <h2 className="text-base font-bold text-gray-900 lg:text-xl">
              {categories.find(c => c.key === activeCategory)?.label} Settings
            </h2>
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto"></div>
              <p className="text-gray-600 font-medium mt-4">Loading settings...</p>
            </div>
          ) : categorySettings.length === 0 ? (
            <div className="p-12 text-center">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <p className="text-gray-600 font-bold text-lg">No settings in this category</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {categorySettings.map((setting) => (
                <div
                  key={setting.key}
                  className="p-5 hover:bg-orange-50 transition-colors lg:p-6"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-bold text-gray-900 mb-1 lg:text-lg">
                        {setting.key.split('.')[1] || setting.key}
                      </h3>
                      {setting.description && (
                        <p className="text-sm text-gray-500 mb-2">{setting.description}</p>
                      )}
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-400 font-medium">Key: {setting.key}</span>
                        <span className={clsx(
                          'px-2 py-0.5 rounded text-xs font-bold',
                          setting.isPublic ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                        )}>
                          {setting.isPublic ? 'Public' : 'Private'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="min-w-[150px]">
                        {renderValue(setting)}
                      </div>
                      {editingKey === setting.key ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSave(setting.key)}
                            className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold text-sm transition-all"
                          >
                            Save
                          </button>
                          <button
                            onClick={handleCancel}
                            className="px-3 py-2 bg-gray-400 hover:bg-gray-500 text-white rounded-lg font-bold text-sm transition-all"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleEdit(setting)}
                          className="px-4 py-2 bg-orange-100 hover:bg-orange-200 text-orange-700 rounded-lg font-bold text-sm transition-all"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* INFO CARD */}
        <div className="mt-5 p-4 bg-blue-50 border-2 border-blue-200 rounded-xl lg:mt-6 lg:p-5">
          <div className="flex gap-3">
            <svg className="w-6 h-6 text-blue-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div>
              <h4 className="font-bold text-blue-900 mb-1">Settings Information</h4>
              <p className="text-sm text-blue-700">
                Changes to settings are applied immediately and affect all users. Be careful when modifying payment and system settings.
                Private settings are only accessible to admin users.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
