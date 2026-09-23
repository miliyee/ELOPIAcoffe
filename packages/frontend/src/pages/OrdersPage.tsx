import React, { useState } from 'react';
import clsx from 'clsx';
import SystemLogo from '../components/SystemLogo';
import { ElopiaLogo } from '../components/ElopiaLogo';

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  specialInstructions?: string;
}

interface Order {
  id: string;
  orderNumber: string;
  tableNumber?: number;
  customerName?: string;
  items: OrderItem[];
  status: 'pending' | 'confirmed' | 'cooking' | 'ready' | 'served' | 'completed';
  totalAmount: number;
  createdAt: Date;
  completedAt?: Date;
  paymentMethod?: string;
  paymentStatus: 'pending' | 'paid' | 'partial';
}

const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([
    {
      id: '1',
      orderNumber: '#ORD-001',
      tableNumber: 5,
      customerName: 'John Doe',
      items: [
        { id: '1', name: 'Grilled Salmon', quantity: 2, price: 24.99 },
        { id: '2', name: 'Caesar Salad', quantity: 1, price: 12.99 },
        { id: '3', name: 'Sparkling Water', quantity: 2, price: 3.99 },
      ],
      status: 'served',
      totalAmount: 70.95,
      createdAt: new Date(Date.now() - 45 * 60000),
      paymentMethod: 'Credit Card',
      paymentStatus: 'pending',
    },
    {
      id: '2',
      orderNumber: '#ORD-002',
      tableNumber: 8,
      customerName: 'Jane Smith',
      items: [
        { id: '1', name: 'Spaghetti Bolognese', quantity: 1, price: 18.99 },
        { id: '2', name: 'Garlic Bread', quantity: 2, price: 5.99 },
        { id: '3', name: 'Red Wine', quantity: 1, price: 12.00 },
      ],
      status: 'cooking',
      totalAmount: 52.96,
      createdAt: new Date(Date.now() - 20 * 60000),
      paymentMethod: undefined,
      paymentStatus: 'pending',
    },
    {
      id: '3',
      orderNumber: '#ORD-003',
      tableNumber: 3,
      customerName: 'Mike Johnson',
      items: [
        { id: '1', name: 'Steak Fillet (Medium)', quantity: 1, price: 35.99 },
        { id: '2', name: 'Vegetables', quantity: 1, price: 8.99 },
        { id: '3', name: 'Potato', quantity: 1, price: 6.99 },
      ],
      status: 'ready',
      totalAmount: 51.97,
      createdAt: new Date(Date.now() - 15 * 60000),
      paymentMethod: undefined,
      paymentStatus: 'pending',
    },
    {
      id: '4',
      orderNumber: '#ORD-004',
      tableNumber: 12,
      items: [
        { id: '1', name: 'Margherita Pizza', quantity: 1, price: 16.99 },
        { id: '2', name: 'Lemonade', quantity: 2, price: 4.99 },
      ],
      status: 'pending',
      totalAmount: 26.96,
      createdAt: new Date(Date.now() - 5 * 60000),
      paymentMethod: undefined,
      paymentStatus: 'pending',
    },
  ]);

  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const updateOrderStatus = (id: string, newStatus: Order['status']) => {
    setOrders(orders.map(o => 
      o.id === id 
        ? { ...o, status: newStatus, completedAt: newStatus === 'completed' ? new Date() : o.completedAt } 
        : o
    ));
  };

  const updatePaymentStatus = (id: string, paymentStatus: Order['paymentStatus']) => {
    setOrders(orders.map(o => 
      o.id === id 
        ? { ...o, paymentStatus } 
        : o
    ));
  };

  const getStatusLabel = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const filteredOrders = orders.filter(order => {
    const matchesStatus = filterStatus === 'all' || order.status === filterStatus;
    const matchesSearch = 
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.tableNumber?.toString().includes(searchTerm);
    return matchesStatus && matchesSearch;
  });

  const stats = {
    total: orders.length,
    pending: orders.filter(o => o.status === 'pending').length,
    cooking: orders.filter(o => o.status === 'cooking').length,
    ready: orders.filter(o => o.status === 'ready').length,
  };

  return (
    <div className="min-h-screen bg-white pb-24">
      <div className="w-full px-4 py-2 lg:px-8 lg:py-4">{/* HEADER - Professional with Centered Title */}
        <div className="mb-4 lg:mb-6">
          <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100 lg:p-5 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-3">
              {/* ELOPIA Logo - Left */}
              <div className="flex-shrink-0">
                <ElopiaLogo size="md" showGlow />
              </div>
              {/* Title - Center */}
              <div className="flex-1 text-center">
                <h1 className="text-xl font-black bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent lg:text-3xl">
                  Orders Dashboard
                </h1>
                <p className="text-xs text-gray-600 font-medium lg:text-sm">ELOPIA Coffee - Order Tracking</p>
              </div>
              {/* Icon - Right */}
              <div className="p-2.5 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl lg:p-3 shadow-lg flex-shrink-0">
                <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* SEARCH & FILTER - Ultra Compact */}
        <div className="flex gap-2 mb-2 lg:gap-3 lg:mb-4">
          <input
            type="text"
            placeholder="Search orders..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-2 py-1.5 border border-gray-300 rounded-lg text-[9px] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-100 transition-all lg:px-4 lg:py-2 lg:text-sm lg:rounded-xl"
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-2 py-1.5 border border-gray-300 rounded-lg text-[9px] bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-100 lg:px-4 lg:py-2 lg:text-sm lg:rounded-xl"
          >
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="cooking">Cooking</option>
            <option value="ready">Ready</option>
            <option value="served">Served</option>
            <option value="completed">Done</option>
          </select>
        </div>

        {/* KPI STATS - Ultra Compact */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-2 lg:gap-4 lg:mb-4">
          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg p-2 border border-yellow-200 lg:p-4 lg:rounded-xl">
            <p className="text-[9px] font-bold text-yellow-700 uppercase lg:text-sm">Pending</p>
            <p className="text-lg font-bold text-yellow-600 mt-0.5 lg:text-3xl lg:mt-1">{stats.pending}</p>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-2 border border-purple-200 lg:p-4 lg:rounded-xl">
            <p className="text-[9px] font-bold text-purple-700 uppercase lg:text-sm">Cooking</p>
            <p className="text-lg font-bold text-purple-600 mt-0.5 lg:text-3xl lg:mt-1">{stats.cooking}</p>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-2 border border-green-200 lg:p-4 lg:rounded-xl">
            <p className="text-[9px] font-bold text-green-700 uppercase lg:text-sm">Ready</p>
            <p className="text-lg font-bold text-green-600 mt-0.5 lg:text-3xl lg:mt-1">{stats.ready}</p>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-2 border border-blue-200 lg:p-4 lg:rounded-xl">
            <p className="text-[9px] font-bold text-blue-700 uppercase lg:text-sm">Revenue</p>
            <p className="text-lg font-bold text-blue-600 mt-0.5 lg:text-3xl lg:mt-1">{orders.reduce((sum, o) => sum + o.totalAmount, 0).toFixed(0)}</p>
            <p className="text-[8px] text-blue-600/70 lg:text-xs">ብር</p>
          </div>
        </div>

        {/* Orders List - Horizontal Professional Cards */}
        <div className="space-y-3">
          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
              <p className="text-gray-600 font-medium text-lg">No orders found</p>
            </div>
          ) : (
            filteredOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-xl shadow-sm hover:shadow-lg border border-gray-200 overflow-hidden transition-all duration-300 hover:border-blue-300"
              >
                <div className="flex items-center gap-4 p-4">
                  {/* Order Number & Status */}
                  <div className="flex-shrink-0">
                    <h3 className="text-lg font-bold text-gray-900">{order.orderNumber}</h3>
                    <span className={clsx(
                      'inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold mt-1',
                      {
                        'bg-yellow-100 text-yellow-700': order.status === 'pending',
                        'bg-purple-100 text-purple-700': order.status === 'cooking',
                        'bg-green-100 text-green-700': order.status === 'ready',
                        'bg-cyan-100 text-cyan-700': order.status === 'served',
                        'bg-gray-100 text-gray-700': order.status === 'completed',
                      }
                    )}>
                      {getStatusLabel(order.status)}
                    </span>
                  </div>

                  {/* Order Details */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-600 font-medium">
                      {order.tableNumber ? `Table ${order.tableNumber}` : 'Takeaway'} • {order.customerName || 'Guest'} • {order.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <p className="text-xs text-gray-600 mt-2">Items:</p>
                    <div className="text-xs text-gray-700 mt-1">
                      {order.items.slice(0, 2).map((item, idx) => (
                        <p key={idx} className="truncate">• {item.name} × {item.quantity}</p>
                      ))}
                      {order.items.length > 2 && (
                        <p className="text-gray-500">+{order.items.length - 2} more items</p>
                      )}
                    </div>
                  </div>

                  {/* Amount & Actions */}
                  <div className="flex-shrink-0 text-right">
                    <p className="text-2xl font-bold text-gray-900">{order.totalAmount.toFixed(0)} ብር</p>
                    <p className="text-sm text-gray-500 font-medium mb-3"></p>
                    <div className="flex gap-2">
                      {order.status === 'pending' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'cooking')}
                          className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold"
                        >
                          Cook
                        </button>
                      )}
                      {order.status === 'cooking' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'ready')}
                          className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold"
                        >
                          Ready
                        </button>
                      )}
                      {order.status === 'ready' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'served')}
                          className="px-3 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-xs font-semibold"
                        >
                          Serve
                        </button>
                      )}
                      {order.status === 'served' && (
                        <>
                          <button
                            onClick={() => updatePaymentStatus(order.id, 'paid')}
                            className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold"
                          >
                            Paid
                          </button>
                          <button
                            onClick={() => updateOrderStatus(order.id, 'completed')}
                            className="px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-xs font-semibold"
                          >
                            Done
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default OrdersPage;
