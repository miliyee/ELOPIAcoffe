import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface Order {
  id: string;
  orderNumber: string;
  tableNumber: string;
  status: string;
  items?: any[];
  totalAmount?: number;
}

const TestOrderChangePage: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [readyOrders, setReadyOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error' | 'info'>('info');

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = () => {
    try {
      const ordersData = localStorage.getItem('restaurant-orders');
      if (ordersData) {
        const allOrders: Order[] = JSON.parse(ordersData);
        const ready = allOrders.filter(o => o.status === 'ready');
        setOrders(allOrders);
        setReadyOrders(ready);
      }
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  };

  const changeOrderTable = (tableNumber: number) => {
    try {
      if (readyOrders.length === 0) {
        setMessage('❌ No ready orders found! Go to Kitchen and mark an order as Ready first.');
        setMessageType('error');
        return;
      }

      const order = readyOrders[0];
      const oldTable = order.tableNumber;
      const newTable = `Table ${tableNumber}`;

      // Update the order
      order.tableNumber = newTable;

      // Save back to localStorage
      localStorage.setItem('restaurant-orders', JSON.stringify(orders));

      const assignedTo = tableNumber <= 3 ? 'MILION' : 'ZERYEHUN';
      
      setMessage(
        `✅ Success!\n\n` +
        `Order ${order.orderNumber}\n` +
        `Changed: ${oldTable} → ${newTable}\n\n` +
        `This table is assigned to: ${assignedTo}\n\n` +
        `Next steps:\n` +
        `1. Login as ${assignedTo}\n` +
        `2. Go to Waiter Dashboard\n` +
        `3. Press F5 to refresh\n` +
        `4. Green banner should appear! 🟢`
      );
      setMessageType('success');

      // Reload orders
      setTimeout(() => {
        loadOrders();
      }, 1000);

    } catch (error: any) {
      setMessage('❌ Error: ' + error.message);
      setMessageType('error');
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '40px 20px'
    }}>
      <div style={{ 
        maxWidth: '900px',
        margin: '0 auto',
        background: 'white',
        borderRadius: '15px',
        padding: '40px',
        boxShadow: '0 10px 40px rgba(0,0,0,0.3)'
      }}>
        {/* Header */}
        <button
          onClick={() => navigate('/')}
          style={{
            background: 'none',
            border: 'none',
            color: '#667eea',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: 'pointer',
            marginBottom: '20px'
          }}
        >
          ← Back to App
        </button>

        <h1 style={{ 
          color: '#667eea',
          textAlign: 'center',
          marginBottom: '10px'
        }}>
          🔧 Order Table Changer
        </h1>
        <p style={{ 
          textAlign: 'center',
          color: '#666',
          marginBottom: '30px'
        }}>
          Testing Tool for Waiter-Specific Filtering
        </p>

        {/* Info Box */}
        <div style={{
          background: '#e3f2fd',
          borderLeft: '5px solid #2196f3',
          padding: '15px',
          borderRadius: '5px',
          marginBottom: '20px'
        }}>
          <strong>📋 How to Use:</strong> Click a table button below to move the first ready order to that table. Then test the waiter dashboards!
        </div>

        {/* Stats */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '15px',
          marginBottom: '30px'
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            padding: '20px',
            borderRadius: '10px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '12px', opacity: 0.9 }}>Total Orders</div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', margin: '10px 0' }}>
              {orders.length}
            </div>
          </div>
          <div style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            padding: '20px',
            borderRadius: '10px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '12px', opacity: 0.9 }}>Ready Orders</div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', margin: '10px 0' }}>
              {readyOrders.length}
            </div>
          </div>
        </div>

        {/* Ready Orders List */}
        <div style={{
          background: '#f8f9fa',
          padding: '20px',
          borderRadius: '10px',
          marginBottom: '20px',
          borderLeft: '5px solid #667eea'
        }}>
          <h2 style={{ color: '#667eea', marginTop: 0 }}>📦 Ready Orders</h2>
          {readyOrders.length === 0 ? (
            <p style={{ color: '#999', textAlign: 'center' }}>
              ❌ No ready orders found.<br />
              Go to Kitchen page and mark an order as "Ready".
            </p>
          ) : (
            readyOrders.map((order) => (
              <div
                key={order.id}
                style={{
                  background: '#f1f8f4',
                  border: '2px solid #4caf50',
                  borderRadius: '8px',
                  padding: '15px',
                  marginBottom: '10px'
                }}
              >
                <div style={{ marginBottom: '8px' }}>
                  <span style={{
                    background: '#4caf50',
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    marginRight: '8px'
                  }}>
                    READY
                  </span>
                  <span style={{
                    background: '#2196f3',
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: 'bold'
                  }}>
                    {order.tableNumber}
                  </span>
                  <strong style={{ marginLeft: '10px' }}>Order {order.orderNumber}</strong>
                </div>
                <div style={{ color: '#666', fontSize: '14px' }}>
                  📦 {order.items?.length || 0} items | 💰 {order.totalAmount || 0} IQD
                </div>
              </div>
            ))
          )}
        </div>

        {/* Action Buttons */}
        <div style={{
          background: '#f8f9fa',
          padding: '20px',
          borderRadius: '10px',
          marginBottom: '20px',
          borderLeft: '5px solid #667eea'
        }}>
          <h2 style={{ color: '#667eea', marginTop: 0 }}>⚡ Quick Change Actions</h2>
          
          <div style={{
            background: '#fff3e0',
            borderLeft: '5px solid #ff9800',
            padding: '15px',
            borderRadius: '5px',
            marginBottom: '20px'
          }}>
            <strong>MILION:</strong> Tables 1, 2, 3 &nbsp;|&nbsp; <strong>ZERYEHUN:</strong> Tables 4, 5, 6
          </div>

          <p><strong>Move First Ready Order To:</strong></p>
          
          <div style={{ marginBottom: '10px' }}>
            <button onClick={() => changeOrderTable(1)} style={buttonStyle}>
              📍 Table 1 (Milion)
            </button>
            <button onClick={() => changeOrderTable(2)} style={buttonStyle}>
              📍 Table 2 (Milion)
            </button>
            <button onClick={() => changeOrderTable(3)} style={buttonStyle}>
              📍 Table 3 (Milion)
            </button>
          </div>
          
          <div>
            <button onClick={() => changeOrderTable(4)} style={buttonStyle}>
              📍 Table 4 (Zeryehun)
            </button>
            <button onClick={() => changeOrderTable(5)} style={buttonStyle}>
              📍 Table 5 (Zeryehun)
            </button>
            <button onClick={() => changeOrderTable(6)} style={buttonStyle}>
              📍 Table 6 (Zeryehun)
            </button>
          </div>

          <button onClick={loadOrders} style={{ ...buttonStyle, marginTop: '15px' }}>
            🔄 Refresh
          </button>
        </div>

        {/* Message Display */}
        {message && (
          <div style={{
            background: messageType === 'success' ? '#e8f5e9' : messageType === 'error' ? '#ffebee' : '#e3f2fd',
            borderLeft: `5px solid ${messageType === 'success' ? '#4caf50' : messageType === 'error' ? '#f44336' : '#2196f3'}`,
            padding: '20px',
            borderRadius: '5px',
            whiteSpace: 'pre-line',
            fontFamily: 'monospace',
            fontSize: '14px',
            marginBottom: '20px'
          }}>
            {message}
          </div>
        )}

        {/* Test Steps */}
        <div style={{
          background: '#f8f9fa',
          padding: '20px',
          borderRadius: '10px',
          borderLeft: '5px solid #667eea'
        }}>
          <h2 style={{ color: '#667eea', marginTop: 0 }}>🧪 Test Steps</h2>
          <ol>
            <li>Click a table button above (e.g., "Table 4")</li>
            <li>Open another browser window or incognito mode</li>
            <li>Login as the assigned waiter (Milion for 1-3, Zeryehun for 4-6)</li>
            <li>Go to Waiter Dashboard and refresh (F5)</li>
            <li><strong>Expected:</strong> Green banner appears for that waiter only!</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

const buttonStyle: React.CSSProperties = {
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  color: 'white',
  border: 'none',
  padding: '12px 24px',
  borderRadius: '8px',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 'bold',
  margin: '5px',
  transition: 'all 0.3s'
};

export default TestOrderChangePage;
