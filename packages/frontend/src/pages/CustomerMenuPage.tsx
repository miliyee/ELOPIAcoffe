import React, { useState, useEffect } from 'react';
import { ElopiaLogo } from '../components/ElopiaLogo';
import { useMenuContext } from '../contexts/MenuContext';

interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  available?: boolean;
  isAvailable?: boolean;
  preparationTime?: number;
  isVegetarian?: boolean;
  isSpicy?: boolean;
  rating?: number;
}

const CustomerMenuPage: React.FC = () => {
  // 🔥 Use MenuContext for API-based menu loading
  const { items: menuItems, loading } = useMenuContext();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [accessExpired, setAccessExpired] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);

  // Check if accessed via menu link (URL param or referrer logic)
  const isMenuLink = window.location.search.includes('source=menu');

  // Token validation and expiration monitoring - ONLY for menu links
  useEffect(() => {
    if (!isMenuLink) {
      console.log('[MENU] No timeout - accessed directly');
      return; // No timeout for direct access or QR code access
    }

    // Create new token when component mounts via menu link
    const token = storeAccessToken('menu');
    console.log('[MENU] Access token created - 3 minute timeout active');

    // Monitor token expiration
    const expirationInterval = setInterval(() => {
      if (!validateAccessToken('menu')) {
        setAccessExpired(true);
        showExpirationWarning();
        clearInterval(expirationInterval);
        
        // Redirect to expired page after 3 seconds
        setTimeout(() => {
          clearAccessToken();
          window.location.href = '/access-expired';
        }, 3000);
        return;
      }

      const remaining = getRemainingTime();
      setTimeRemaining(remaining);

      // Show reminder at 30 seconds remaining
      if (remaining > 0 && remaining <= 30000 && remaining > 27000) {
        showRefreshReminder(Math.floor(remaining / 1000));
      }
    }, 1000);

    return () => clearInterval(expirationInterval);
  }, [isMenuLink]);

  // Prevent access if token expired (only applies to menu links)
  if (isMenuLink && accessExpired) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-white flex items-center justify-center">
        <div className="text-center p-8">
          <div className="text-8xl mb-6">⏱️</div>
          <h1 className="text-3xl font-bold text-red-600 mb-4">Access Expired</h1>
          <p className="text-gray-600 mb-6">
            Menu link has expired after 3 minutes for security reasons.
          </p>
          <p className="text-lg font-semibold text-gray-800 mb-8">
            Please request a new menu link or scan the table QR code.
          </p>
          <div className="inline-block px-6 py-3 bg-red-100 text-red-800 rounded-lg border-2 border-red-300">
            Security measure to protect menu content
          </div>
        </div>
      </div>
    );
  }

  // Log when menu items change
  useEffect(() => {
    console.log('🔥 [CustomerMenu] Menu items loaded from API:', menuItems.length);
  }, [menuItems]);

  // Custom categories
  const customCategories = [
    { 
      id: 'All', 
      name: 'All Items', 
      icon: (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
        </svg>
      ),
      color: 'from-orange-500 to-orange-500' 
    },
    { 
      id: 'hot-drink', 
      name: 'Hot Drinks', 
      icon: (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
        </svg>
      ),
      color: 'from-orange-500 to-orange-500' 
    },
    { 
      id: 'ice-drink', 
      name: 'Ice Drinks', 
      icon: (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
        </svg>
      ),
      color: 'from-orange-500 to-orange-500' 
    },
    { 
      id: 'juice', 
      name: 'Juices', 
      icon: (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
        </svg>
      ),
      color: 'from-orange-500 to-orange-500' 
    },
    { 
      id: 'food', 
      name: 'Food', 
      icon: (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
          <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.5 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm-5 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm-2 4a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm5 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" clipRule="evenodd" />
        </svg>
      ),
      color: 'from-red-500 to-orange-500' 
    },
    { 
      id: 'soft-drink', 
      name: 'Soft Drink', 
      icon: (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2H6zm1 2a1 1 0 000 2h6a1 1 0 100-2H7zm6 7a1 1 0 011 1v3a1 1 0 11-2 0v-3a1 1 0 011-1zm-3 3a1 1 0 100 2 1 1 0 000-2zm-4 1a1 1 0 112 0 1 1 0 01-2 0zm1-5a1 1 0 100 2 1 1 0 000-2zm3 1a1 1 0 112 0 1 1 0 01-2 0z" clipRule="evenodd" />
        </svg>
      ),
      color: 'from-blue-500 to-cyan-500' 
    },
    { 
      id: 'extra', 
      name: 'Extra', 
      icon: (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 3.5a1.5 1.5 0 013 0V4a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-.5a1.5 1.5 0 000 3h.5a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-.5a1.5 1.5 0 00-3 0v.5a1 1 0 01-1 1H6a1 1 0 01-1-1v-3a1 1 0 00-1-1h-.5a1.5 1.5 0 010-3H4a1 1 0 001-1V6a1 1 0 011-1h3a1 1 0 001-1v-.5z" />
        </svg>
      ),
      color: 'from-purple-500 to-pink-500' 
    },
    { 
      id: 'coffee-powder', 
      name: 'Coffee Powder', 
      icon: (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm3.293 1.293a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414-1.414L7.586 10 5.293 7.707a1 1 0 010-1.414zM11 12a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
        </svg>
      ),
      color: 'from-amber-600 to-orange-600' 
    },
    { 
      id: 'traditional', 
      name: 'Traditional', 
      icon: (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
        </svg>
      ),
      color: 'from-green-600 to-teal-600' 
    },
  ];

  // Filter items based on category and search
  const filteredItems = menuItems.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.categoryId === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch && item.isAvailable !== false;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-orange-50">
      
      {/* Hero Header - Premium Design */}
      <div className="relative bg-gradient-to-r from-orange-600 via-orange-600 to-orange-700 overflow-hidden">
        {/* Decorative Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10">
            <svg className="w-20 h-20 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="absolute top-20 right-20">
            <svg className="w-16 h-16 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
              <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.5 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm-5 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm-2 4a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm5 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="absolute bottom-10 left-1/3">
            <svg className="w-14 h-14 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
            </svg>
          </div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-12">
          {/* Logo Section */}
          <div className="flex justify-center mb-6">
            <div className="bg-white rounded-3xl p-6 shadow-2xl transform hover:scale-105 transition-transform duration-300">
              <ElopiaLogo size="lg" />
            </div>
          </div>

          {/* Title Section */}
          <div className="text-center text-white">
            <h1 className="text-5xl md:text-6xl font-black mb-4 drop-shadow-lg">
              Our Menu
            </h1>
            <p className="text-xl md:text-2xl font-medium text-orange-100 mb-2">
              Discover Premium Coffee & Delicious Delights
            </p>
            <div className="flex items-center justify-center gap-2 text-orange-200">
              <span className="w-2 h-2 bg-orange-300 rounded-full animate-pulse"></span>
              <p className="text-sm font-semibold">Freshly Prepared Daily</p>
              <span className="w-2 h-2 bg-orange-300 rounded-full animate-pulse"></span>
            </div>
          </div>
        </div>

        {/* Wave Bottom Border */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 100" className="w-full h-12 md:h-16">
            <path
              fill="#ffffff"
              d="M0,50 C360,80 720,80 1080,50 C1320,30 1440,20 1440,20 L1440,100 L0,100 Z"
            />
          </svg>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8 -mt-8 relative z-20">
        
        {/* Search Bar - Elegant */}
        <div className="mb-8">
          <div className="relative max-w-2xl mx-auto">
            <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
              <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search our delicious menu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-16 pr-6 py-5 bg-white border-2 border-gray-200 rounded-2xl text-lg focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all shadow-lg hover:shadow-xl"
            />
          </div>
        </div>

        {/* Category Filter - Beautiful Pills */}
        <div className="mb-10">
          <div className="flex flex-wrap justify-center gap-4">
            {customCategories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`group relative px-8 py-4 rounded-2xl font-bold text-lg transition-all transform hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl ${
                  selectedCategory === category.id
                    ? `bg-gradient-to-r ${category.color} text-white`
                    : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-orange-400'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span>{category.icon}</span>
                  <span>{category.name}</span>
                </div>
                {selectedCategory === category.id && (
                  <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-white rounded-full"></div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Items - Professional List View */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="w-20 h-20 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 font-semibold text-lg">Loading our delicious menu...</p>
            </div>
          </div>
        ) : filteredItems.length > 0 ? (
          <div className="max-w-4xl mx-auto space-y-4 mb-12">
            {filteredItems.map((item, index) => (
              <div
                key={item.id}
                className="group bg-white rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 border-gray-100 hover:border-orange-400 transform hover:-translate-y-1"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-stretch">
                  {/* Item Image with ELOPIA Logo - Left Side */}
                  <div className="relative w-48 md:w-56 lg:w-64 h-40 md:h-44 lg:h-48 flex-shrink-0 flex items-center justify-center overflow-hidden">
                    <div className="relative z-10 w-full h-full bg-white rounded-2xl shadow-2xl flex items-center justify-center p-6 border border-gray-100 transform group-hover:scale-105 transition-transform duration-300">
                      <ElopiaLogo size="xl" />
                    </div>
                    
                    {/* Availability Badge */}
                    {(item.available === false || item.isAvailable === false) && (
                      <div className="absolute bottom-2 left-2 right-2 bg-red-500 text-white px-2 py-1 rounded-lg text-xs font-bold shadow-lg text-center">
                        Unavailable
                      </div>
                    )}

                    {/* Rating Badge */}
                    {item.rating && (
                      <div className="absolute top-2 right-2 bg-orange-400 text-gray-900 px-2 py-1 rounded-full text-xs font-bold shadow-lg flex items-center gap-1">
                        <span>⭐</span>
                        <span>{item.rating}</span>
                      </div>
                    )}
                  </div>

                  {/* Item Details - Right Side */}
                  <div className="flex-1 p-5 md:p-6 flex flex-col justify-between">
                    {/* Top Section: Name, Description, Badges */}
                    <div className="flex-1">
                      {/* Name & Price Row */}
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div className="flex-1">
                          <h3 className="text-xl md:text-2xl font-black text-gray-900 leading-tight group-hover:text-orange-600 transition-colors">
                            {item.name}
                          </h3>
                        </div>
                        <div className="flex-shrink-0 text-right">
                          <div className="inline-flex items-baseline bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-2 rounded-xl shadow-lg">
                            <span className="text-2xl md:text-3xl font-black">{item.price.toFixed(0)}</span>
                            <span className="text-sm font-bold ml-1">ብር</span>
                          </div>
                        </div>
                      </div>

                      {/* Description */}
                      {item.description && (
                        <p className="text-gray-600 text-sm md:text-base leading-relaxed mb-4">
                          {item.description}
                        </p>
                      )}

                      {/* Badges Row */}
                      <div className="flex flex-wrap gap-2">
                        {item.preparationTime && (
                          <span className="inline-flex items-center gap-1.5 bg-orange-100 text-orange-700 px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                            </svg>
                            {item.preparationTime} min
                          </span>
                        )}
                        {item.isVegetarian && (
                          <span className="inline-flex items-center gap-1.5 bg-orange-100 text-orange-700 px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M5.5 16.5A7.5 7.5 0 0113 9c0-3.866-2.91-7-6.5-7a.5.5 0 01-.5-.5v-.5a.5.5 0 011 0v.5c4.142 0 7.5 3.582 7.5 8a8.5 8.5 0 11-17 0 .5.5 0 011 0 7.5 7.5 0 007.5 7.5z" clipRule="evenodd" />
                            </svg>
                            Vegetarian
                          </span>
                        )}
                        {item.isSpicy && (
                          <span className="inline-flex items-center gap-1.5 bg-red-100 text-red-700 px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                            </svg>
                            Spicy
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bottom Section: Decorative Line */}
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                          <span className="font-medium">Fresh & Made to Order</span>
                        </div>
                        <div className="text-orange-600 font-semibold">
                          Item #{index + 1}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Hover Effect Border */}
                <div className="h-1 bg-gradient-to-r from-orange-500 via-orange-500 to-orange-500 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="mb-6 flex justify-center">
              <svg className="w-24 h-24 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h3 className="text-3xl font-bold text-gray-900 mb-2">No items found</h3>
            <p className="text-gray-600 text-lg">Try adjusting your search or filters</p>
          </div>
        )}
      </div>

      {/* Footer - Call to Action */}
      <div className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 mt-12">
        <div className="max-w-7xl mx-auto px-6 py-12 text-center">
          <div className="mb-6">
            <div className="inline-block bg-white rounded-2xl p-4 shadow-xl mb-4">
              <ElopiaLogo size="sm" />
            </div>
          </div>
          <h2 className="text-3xl font-black text-white mb-3">Visit Us Today!</h2>
          <p className="text-gray-300 text-lg mb-6 max-w-2xl mx-auto">
            Experience the finest coffee and cuisine in a warm, welcoming atmosphere
          </p>
          <div className="flex items-center justify-center gap-2 text-orange-400">
            <span className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"></span>
            <p className="text-sm font-semibold">Open Daily • Fresh Ingredients • Premium Quality</p>
            <span className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"></span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerMenuPage;
