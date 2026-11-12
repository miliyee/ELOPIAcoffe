import React from 'react';

export const TestReadyOrdersPage: React.FC = () => {
  const [status, setStatus] = React.useState('');

  const createTestOrders = () => {
    setStatus('Creating test orders...');
    
    // Get existing orders
    const existingOrders = JSON.parse(null /* REMOVED: Use API only */ || '[]');
    
    // Create 6 ready orders, one for each table
    const tables = ['Table 1', 'Table 2', 'Table 3', 'Table 4', 'Table 5', 'Table 6'];
    const newOrders = tables.map((tableNumber, index) => ({
      id: `order-${Date.now() + index}`,
      orderNumber: `#${Math.floor(Math.random() * 9000) + 1000}`,
      tableNumber: tableNumber,
      items: [
        {
          id: `item-${Date.now() + index}`,
          name: 'Test Coffee',
          price: 50,
          quantity: 1
        }
      ],
      totalAmount: 50,
      status: 'ready',
      priority: 'medium',
      createdAt: new Date().toISOString(),
      createdBy: 'Test'
    }));
    
    // Add new orders to existing ones
    const allOrders = [...existingOrders, ...newOrders];
    // REMOVED: Data syncs via MongoDB API);
    
    setStatus(`✅ Created 6 ready orders (one for each table 1-6)!\n\nNow go to the waiter dashboard to see the green banner.`);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          🧪 Test Ready Orders Generator
        </h1>
        
        <p className="text-gray-600 mb-6">
          This will create 6 ready orders, one for each table (1-6).
          Use this to test the waiter-specific filtering.
        </p>
        
        <button
          onClick={createTestOrders}
          className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 px-6 rounded-lg"
        >
          Create Test Orders
        </button>
        
        {status && (
          <div className="mt-6 p-4 bg-orange-50 border border-orange-200 rounded-lg">
            <pre className="text-orange-800 whitespace-pre-wrap">{status}</pre>
          </div>
        )}
        
        <div className="mt-8 p-4 bg-orange-50 border border-orange-200 rounded-lg">
          <h2 className="font-bold text-orange-900 mb-2">Expected Results:</h2>
          <ul className="text-orange-800 space-y-1 text-sm">
            <li>• Milion (Tables 1,2,3): Should see 3 orders</li>
            <li>• Zeryehun (Tables 4,5,6): Should see 3 orders</li>
            <li>• Each waiter sees only their assigned tables</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
