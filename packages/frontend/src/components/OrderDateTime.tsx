import React from 'react';
import { getOrderDateTime } from '../utils/ethiopianDateTime';

interface OrderDateTimeProps {
  timestamp: string | Date;
  variant?: 'compact' | 'full';
  className?: string;
}

/**
 * Professional mini UI component for displaying order time and date
 * in Ethiopian calendar with Amharic text
 */
export const OrderDateTime: React.FC<OrderDateTimeProps> = ({ 
  timestamp, 
  variant = 'compact',
  className = '' 
}) => {
  const { time, date } = getOrderDateTime(timestamp);
  
  if (variant === 'compact') {
    return (
      <div className={`order-datetime-compact ${className}`}>
        <div className="order-time">
          <span className="time-label">Time</span>
          <span className="time-value">{time}</span>
        </div>
        <div className="order-date">
          <span className="date-label">Date</span>
          <span className="date-value">{date}</span>
        </div>
      </div>
    );
  }
  
  return (
    <div className={`order-datetime-full ${className}`}>
      <div className="datetime-row">
        <div className="datetime-icon">🕐</div>
        <div className="datetime-content">
          <div className="datetime-time">{time}</div>
          <div className="datetime-date">{date}</div>
        </div>
      </div>
    </div>
  );
};

// Add CSS styles
const styles = `
/* Order DateTime Compact Style */
.order-datetime-compact {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
  border-radius: 8px;
  border-left: 3px solid #FF6B35;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
  min-width: 180px;
}

.order-time,
.order-date {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.time-label,
.date-label {
  font-size: 10px;
  font-weight: 600;
  color: #6c757d;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.time-value {
  font-size: 14px;
  font-weight: 700;
  color: #FF6B35;
  font-family: 'Courier New', monospace;
  letter-spacing: 0.5px;
}

.date-value {
  font-size: 11px;
  font-weight: 500;
  color: #495057;
  line-height: 1.4;
}

/* Order DateTime Full Style */
.order-datetime-full {
  padding: 10px 12px;
  background: linear-gradient(135deg, #fff 0%, #f8f9fa 100%);
  border-radius: 10px;
  border: 1px solid #dee2e6;
  box-shadow: 0 2px 6px rgba(0,0,0,0.08);
}

.datetime-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.datetime-icon {
  font-size: 20px;
  min-width: 24px;
  text-align: center;
}

.datetime-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.datetime-time {
  font-size: 15px;
  font-weight: 700;
  color: #FF6B35;
  font-family: 'Courier New', monospace;
  letter-spacing: 0.5px;
}

.datetime-date {
  font-size: 12px;
  font-weight: 500;
  color: #495057;
  line-height: 1.4;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .order-datetime-compact {
    min-width: 150px;
    padding: 6px 8px;
    gap: 4px;
  }
  
  .time-value {
    font-size: 13px;
  }
  
  .date-value {
    font-size: 10px;
  }
  
  .datetime-time {
    font-size: 14px;
  }
  
  .datetime-date {
    font-size: 11px;
  }
}

/* Dark mode support */
@media (prefers-color-scheme: dark) {
  .order-datetime-compact {
    background: linear-gradient(135deg, #2d3748 0%, #1a202c 100%);
  }
  
  .time-label,
  .date-label {
    color: #a0aec0;
  }
  
  .date-value {
    color: #cbd5e0;
  }
  
  .order-datetime-full {
    background: linear-gradient(135deg, #2d3748 0%, #374151 100%);
    border-color: #4a5568;
  }
  
  .datetime-date {
    color: #cbd5e0;
  }
}
`;

// Inject styles
if (typeof document !== 'undefined') {
  const styleId = 'order-datetime-styles';
  if (!document.getElementById(styleId)) {
    const styleSheet = document.createElement('style');
    styleSheet.id = styleId;
    styleSheet.textContent = styles;
    document.head.appendChild(styleSheet);
  }
}
