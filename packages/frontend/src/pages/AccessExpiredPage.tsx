import React from 'react';
import { ElopiaLogo } from '../components/ElopiaLogo';

const AccessExpiredPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-white flex items-center justify-center p-6">
      <div className="max-w-2xl w-full text-center">
        {/* Logo */}
        <div className="mb-8 flex justify-center">
          <div className="bg-white rounded-3xl p-8 shadow-2xl">
            <ElopiaLogo size="lg" />
          </div>
        </div>

        {/* Expired Icon */}
        <div className="text-9xl mb-8 animate-pulse">⏱️</div>

        {/* Main Message */}
        <h1 className="text-4xl md:text-5xl font-black text-red-600 mb-6">
          Access Expired
        </h1>

        <p className="text-xl text-gray-700 mb-4 font-semibold">
          This link has expired after 3 minutes
        </p>

        <p className="text-lg text-gray-600 mb-8">
          For security reasons, table links and menu access expire automatically
        </p>

        {/* Security Info Box */}
        <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-6 mb-8">
          <div className="flex items-start gap-4">
            <svg className="w-8 h-8 text-red-600 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
            </svg>
            <div className="text-left">
              <h3 className="font-bold text-red-800 text-lg mb-2">Security Protection</h3>
              <p className="text-red-700 text-sm">
                Time-limited access prevents unauthorized copying of menu content and protects our restaurant's intellectual property.
              </p>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            To Continue:
          </h2>

          <div className="space-y-4 text-left">
            <div className="flex items-start gap-4 p-4 bg-orange-50 rounded-xl border-2 border-orange-200">
              <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center flex-shrink-0 text-white font-bold text-xl">
                1
              </div>
              <div>
                <h3 className="font-bold text-gray-900 mb-1">Scan QR Code Again</h3>
                <p className="text-gray-600 text-sm">Ask your waiter or scan the table QR code to get a fresh link</p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 bg-orange-50 rounded-xl border-2 border-orange-200">
              <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center flex-shrink-0 text-white font-bold text-xl">
                2
              </div>
              <div>
                <h3 className="font-bold text-gray-900 mb-1">Copy New Link</h3>
                <p className="text-gray-600 text-sm">Get a fresh link from the restaurant system and paste it in your browser</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <p className="text-sm text-gray-500">
          Thank you for understanding. This security measure helps protect our business.
        </p>
      </div>
    </div>
  );
};

export default AccessExpiredPage;
