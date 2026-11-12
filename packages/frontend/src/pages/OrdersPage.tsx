import React from 'react';
import { ElopiaLogo } from '../components/ElopiaLogo';

const OrdersPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50 to-slate-50 flex items-center justify-center p-6">
      <div className="text-center max-w-2xl w-full animate-fade-in">
        {/* Logo */}
        <div className="mb-12 flex justify-center">
          <div className="bg-white rounded-3xl p-6 shadow-lg border border-gray-100">
            <ElopiaLogo size="lg" showGlow />
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-white rounded-3xl shadow-xl border-2 border-gray-100 p-12 md:p-16">
          {/* Icon */}
          <div className="mb-8 inline-block">
            <div className="w-24 h-24 md:w-32 md:h-32 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center shadow-2xl animate-pulse-slow">
              <span className="text-5xl md:text-6xl">⏳</span>
            </div>
          </div>

          {/* Coming Soon Text */}
          <h1 className="text-5xl md:text-7xl font-black bg-gradient-to-r from-orange-600 via-orange-600 to-orange-600 bg-clip-text text-transparent mb-6 animate-gradient">
            Coming Soon
          </h1>

          {/* Subtitle */}
          <p className="text-xl md:text-2xl text-gray-600 font-semibold mb-8">
            Orders Management
          </p>

          {/* Description */}
          <p className="text-base md:text-lg text-gray-500 leading-relaxed max-w-md mx-auto">
            We're building an amazing experience for you. Stay tuned for updates.
          </p>

          {/* Status Indicator */}
          <div className="mt-10 inline-flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-orange-50 to-orange-50 border-2 border-orange-200 rounded-full">
            <span className="w-2.5 h-2.5 bg-orange-500 rounded-full animate-pulse"></span>
            <span className="text-orange-700 font-bold text-sm">Under Development</span>
          </div>
        </div>

        {/* Decorative Dots */}
        <div className="mt-8 flex justify-center gap-2">
          <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
          <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
        </div>
      </div>

      {/* Animations */}
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes gradient {
          0%, 100% {
            background-size: 200% 200%;
            background-position: left center;
          }
          50% {
            background-size: 200% 200%;
            background-position: right center;
          }
        }

        @keyframes pulse-slow {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.05);
            opacity: 0.9;
          }
        }

        .animate-fade-in {
          animation: fadeIn 1s ease-out;
        }

        .animate-gradient {
          animation: gradient 3s ease infinite;
        }

        .animate-pulse-slow {
          animation: pulse-slow 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default OrdersPage;
