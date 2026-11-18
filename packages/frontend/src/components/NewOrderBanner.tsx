import React, { useEffect, useRef } from 'react';
import clsx from 'clsx';

interface NewOrder {
  id: string;
  orderNumber: string;
  tableNumber: string;
  waiterName: string;
  timestamp: Date;
  items: any[];
}

interface NewOrderBannerProps {
  orders: NewOrder[];
  onDismiss: (orderId: string) => void;
}

export const NewOrderBanner: React.FC<NewOrderBannerProps> = ({ orders, onDismiss }) => {
  const prevOrderCountRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Create notification sound effect
  useEffect(() => {
    // Create audio element for notification sound (kitchen bell)
    audioRef.current = new Audio();
    // Using a simple beep sound via data URI (kitchen bell sound)
    audioRef.current.src = 'data:audio/wav;base64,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';
    audioRef.current.volume = 0.5;
  }, []);

  // Play sound when new orders arrive
  useEffect(() => {
    if (orders.length > prevOrderCountRef.current && prevOrderCountRef.current > 0) {
      // New order detected, play sound
      if (audioRef.current) {
        audioRef.current.play().catch(err => console.log('Audio play failed:', err));
      }
    }
    prevOrderCountRef.current = orders.length;
  }, [orders.length]);

  if (orders.length === 0) return null;

  // Show max 3 banners at once
  const displayedOrders = orders.slice(0, 3);

  return (
    <div className="fixed top-0 left-0 right-0 z-50 p-4 space-y-2">
      {displayedOrders.map((order) => (
        <div
          key={order.id}
          className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-6 py-4 rounded-lg shadow-2xl animate-pulse-subtle flex items-center justify-between max-w-4xl mx-auto border-2 border-orange-300"
        >
          <div className="flex items-center space-x-4 flex-1">
            {/* Bell Icon */}
            <div className="bg-white/20 p-3 rounded-full">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
              </svg>
            </div>

            {/* Order Info */}
            <div className="flex-1">
              <div className="flex items-baseline space-x-3">
                <h3 className="text-xl font-bold">New Order #{order.orderNumber}</h3>
                <span className="text-sm bg-white/20 px-2 py-1 rounded">
                  {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="flex items-center space-x-4 mt-1 text-sm">
                <span className="flex items-center">
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                  </svg>
                  {order.waiterName}
                </span>
                <span className="flex items-center">
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5 3a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V5a2 2 0 00-2-2H5zm9 4a1 1 0 10-2 0v6a1 1 0 102 0V7zm-3 2a1 1 0 10-2 0v4a1 1 0 102 0V9zm-3 3a1 1 0 10-2 0v1a1 1 0 102 0v-1z" clipRule="evenodd" />
                  </svg>
                  Table {order.tableNumber}
                </span>
                <span className="text-xs opacity-90">
                  {new Date(order.timestamp).toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit'
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Dismiss Button */}
          <button
            onClick={() => onDismiss(order.id)}
            className="ml-4 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg font-semibold transition-colors flex items-center space-x-2"
          >
            <span>Got it</span>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </button>
        </div>
      ))}
      {orders.length > 3 && (
        <div className="text-center text-sm text-gray-600 bg-white/90 rounded-lg py-2 max-w-4xl mx-auto">
          +{orders.length - 3} more order{orders.length - 3 !== 1 ? 's' : ''} pending
        </div>
      )}
    </div>
  );
};

// Add subtle pulse animation to globals.css or here via style tag
export const BannerStyles = `
@keyframes pulse-subtle {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.02); }
}
.animate-pulse-subtle {
  animation: pulse-subtle 2s ease-in-out infinite;
}
`;
