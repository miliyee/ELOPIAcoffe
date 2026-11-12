import React, { useState } from 'react';
import { MenuItem } from '../../services/menuService';
import clsx from 'clsx';

interface MenuItemCardProps {
  item: MenuItem;
  onAddToCart?: (item: MenuItem) => void;
}

const MenuItemCard: React.FC<MenuItemCardProps> = ({ item, onAddToCart }) => {
  const [quantity, setQuantity] = useState(1);
  const [showAddOptions, setShowAddOptions] = useState(false);

  const handleAddToCart = () => {
    if (onAddToCart) {
      for (let i = 0; i < quantity; i++) {
        onAddToCart(item);
      }
    }
    setQuantity(1);
    setShowAddOptions(false);
  };

  return (
    <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden h-full flex flex-col border border-gray-200/60 hover:border-primary-400/60 group">
      {/* Icon Header - Luxury Style */}
      <div className="relative h-36 bg-gradient-to-br from-primary-50 via-gray-50 to-white overflow-hidden flex items-center justify-center border-b-2 border-gray-100/50">
        {/* Decorative background pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-2 left-2 w-20 h-20 bg-primary-600 rounded-full"></div>
          <div className="absolute bottom-0 right-4 w-32 h-32 bg-primary-400 rounded-full"></div>
        </div>

        {/* Icon */}
        <div className="relative z-10 text-8xl group-hover:scale-125 transition-transform duration-300 drop-shadow-md">
          {item.image}
        </div>
      </div>

      {/* Content */}
      <div className="p-6 flex flex-col flex-1">
        {/* Name */}
        <h3 className="text-lg font-bold text-gray-900 mb-1 line-clamp-2 leading-tight">{item.name}</h3>

        {/* Description */}
        <p className="text-sm text-gray-600 mb-3 line-clamp-2 flex-1 leading-relaxed italic">{item.description}</p>

        {/* Rating & Price Row */}
        <div className="flex items-center justify-between mb-3">
          {/* Rating */}
          {item.rating && (
            <div className="flex items-center gap-1">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <span
                    key={i}
                    className={clsx(
                      'text-xs',
                      i < Math.round(item.rating || 0) ? 'text-orange-400' : 'text-gray-300'
                    )}
                  >
                    ★
                  </span>
                ))}
              </div>
              <span className="text-xs font-semibold text-gray-700 ml-1">
                {item.rating.toFixed(1)}
              </span>
            </div>
          )}

          {/* Prep Time */}
          <span className="text-xs font-medium text-gray-600 bg-gray-100/80 px-2.5 py-1 rounded-full">
            ⏱️ {item.preparationTime}m
          </span>
        </div>

        {/* Price and Button */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-gray-200/50">
          <div>
            <p className="text-xs text-gray-500 font-medium">Starting from</p>
            <p className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-primary-700 bg-clip-text text-transparent">
              {item.price.toFixed(2)} ብር
            </p>
          </div>

          {!showAddOptions ? (
            <button
              onClick={() => setShowAddOptions(true)}
              disabled={!item.isAvailable}
              className={clsx(
                'px-5 py-3 rounded-xl font-bold transition-all duration-200 flex-1',
                item.isAvailable
                  ? 'bg-gradient-to-r from-primary-600 to-primary-700 text-white hover:shadow-lg hover:scale-105 active:scale-95'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              )}
            >
              {item.isAvailable ? '🛒 Add' : 'Unavailable'}
            </button>
          ) : (
            <div className="flex gap-2 items-center bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-1.5 border border-gray-300 flex-1">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-8 h-8 rounded-lg bg-white hover:bg-primary-100 transition-colors font-bold text-gray-700 shadow-sm hover:shadow-md"
              >
                −
              </button>
              <span className="flex-1 text-center font-bold text-sm text-gray-900">{quantity}</span>
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="w-8 h-8 rounded-lg bg-white hover:bg-primary-100 transition-colors font-bold text-gray-700 shadow-sm hover:shadow-md"
              >
                +
              </button>
            </div>
          )}
        </div>

        {/* Add/Cancel Buttons */}
        {showAddOptions && (
          <div className="flex gap-2 mt-4">
            <button
              onClick={handleAddToCart}
              className="flex-1 bg-gradient-to-r from-primary-600 to-primary-700 text-white py-3 rounded-xl font-bold hover:shadow-lg transition-all hover:scale-105"
            >
              ✓ Add to Cart
            </button>
            <button
              onClick={() => {
                setShowAddOptions(false);
                setQuantity(1);
              }}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-300 transition-colors"
            >
              ✕ Cancel
            </button>
          </div>
        )}

        {/* Badges */}
        {(item.isVegetarian || item.isSpicy) && (
          <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200/50">
            {item.isVegetarian && (
              <span className="inline-flex items-center gap-1 bg-orange-100/80 text-orange-700 px-2.5 py-1 rounded-full text-xs font-bold">
                🌱 Vegetarian
              </span>
            )}
            {item.isSpicy && (
              <span className="inline-flex items-center gap-1 bg-red-100/80 text-red-700 px-2.5 py-1 rounded-full text-xs font-bold">
                🌶️ Spicy
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MenuItemCard;
