import React from 'react';
import { MenuCategory } from '../../services/menuService';
import clsx from 'clsx';

interface CategoryFilterProps {
  categories: MenuCategory[];
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
}

const CategoryFilter: React.FC<CategoryFilterProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
}) => {
  return (
    <div className="bg-gradient-to-r from-white to-gray-50 rounded-2xl shadow-md p-6 mb-8 border border-gray-200">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-gray-700 mb-4">📂 FILTER BY CATEGORY</h3>
      </div>

      <div className="flex gap-3 pb-2 overflow-x-auto">
        {/* All Categories Button */}
        <button
          onClick={() => onSelectCategory(null)}
          className={clsx(
            'px-5 py-3 rounded-xl font-bold whitespace-nowrap transition-all duration-200 flex items-center gap-2 shadow-sm hover:shadow-md',
            selectedCategory === null
              ? 'bg-gradient-to-r from-primary-600 to-primary-700 text-white shadow-lg scale-105'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          )}
        >
          <span className="text-lg">📋</span>
          All Items
        </button>

        {/* Category Buttons */}
        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => onSelectCategory(category.id)}
            className={clsx(
              'px-5 py-3 rounded-xl font-bold whitespace-nowrap transition-all duration-200 flex items-center gap-2 shadow-sm hover:shadow-md',
              selectedCategory === category.id
                ? 'bg-gradient-to-r from-primary-600 to-primary-700 text-white shadow-lg scale-105'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            )}
          >
            <span className="text-xl">{category.icon}</span>
            <span>{category.name}</span>
          </button>
        ))}
      </div>

      {/* Category Info */}
      {selectedCategory && (
        <div className="mt-5 pt-5 border-t border-gray-200">
          <div className="bg-gradient-to-r from-primary-50 to-orange-50 p-4 rounded-xl border border-primary-200">
            <p className="text-sm text-gray-700 leading-relaxed">
              <span className="font-bold text-primary-600">
                {categories.find((c) => c.id === selectedCategory)?.name}:
              </span>{' '}
              {categories.find((c) => c.id === selectedCategory)?.description}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryFilter;
