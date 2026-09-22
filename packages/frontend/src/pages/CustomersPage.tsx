import React from 'react';
import SystemLogo from '../components/SystemLogo';

const CustomersPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* System Logo */}
      <div className="flex items-center gap-3 p-8 border-b border-gray-200">
        <SystemLogo size="small" className="flex-shrink-0" />
      </div>
      <h1 className="text-3xl font-bold p-8">Customer Menu & Ordering</h1>
      <div className="p-8">
        <p className="text-gray-600">Customer QR-based ordering interface coming soon...</p>
      </div>
    </div>
  );
};

export default CustomersPage;
