import React from 'react';

const DebugPage: React.FC = () => {
  const handleTestLocalStorage = () => {
    const testData = { test: 'hello', timestamp: Date.now() };
    localStorage.setItem('test-data', JSON.stringify(testData));
    console.log('✅ Saved to localStorage:', testData);
    alert(`✅ Saved: ${JSON.stringify(testData)}`);
  };

  const handleReadLocalStorage = () => {
    const data = localStorage.getItem('test-data');
    console.log('✅ Read from localStorage:', data);
    alert(`✅ Read: ${data}`);
  };

  const handleCheckMenuItems = () => {
    const menuItems = localStorage.getItem('restaurant-menu-items');
    console.log('Menu items in localStorage:', menuItems);
    alert(`Menu items: ${menuItems || 'EMPTY'}`);
  };

  const handleClearLocalStorage = () => {
    localStorage.clear();
    console.log('✅ localStorage cleared');
    alert('✅ localStorage cleared');
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Debug Console</h1>
        
        <div className="bg-white rounded-lg shadow-lg p-8 space-y-4">
          <button
            onClick={handleTestLocalStorage}
            className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg"
          >
            Test localStorage Save
          </button>

          <button
            onClick={handleReadLocalStorage}
            className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg"
          >
            Test localStorage Read
          </button>

          <button
            onClick={handleCheckMenuItems}
            className="w-full px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg"
          >
            Check Menu Items
          </button>

          <button
            onClick={handleClearLocalStorage}
            className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg"
          >
            Clear localStorage
          </button>

          <div className="mt-8 p-4 bg-gray-100 rounded text-sm">
            <p className="font-bold mb-2">Instructions:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Click "Test localStorage Save" to save test data</li>
              <li>Refresh the page</li>
              <li>Click "Test localStorage Read" - should still have the data</li>
              <li>Click "Check Menu Items" to see if menu items are persisted</li>
              <li>Check browser console for debug logs</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DebugPage;
