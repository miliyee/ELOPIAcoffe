import React from 'react';
import { MenuCategory } from '../../services/menuService';
import clsx from 'clsx';

interface CategoryFormModalProps {
  isOpen: boolean;
  categoryForm: Partial<MenuCategory>;
  onFormChange: (form: Partial<MenuCategory>) => void;
  onSubmit: () => void;
  onCancel: () => void;
  isEdit?: boolean;
}

// Professional SVG Icons for categories
const CategoryIcons = {
  appetizers: (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
    </svg>
  ),
  salads: (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2c-5.52 0-10 4.48-10 10 0 1.54.35 3 .94 4.3L2.5 21.5c-1.17 1.17-.29 3.17 1.41 3.41 1.31.18 2.27.56 3.22 1.48.95.92 1.33 1.89 1.51 3.22.24 1.7 2.24 2.58 3.41 1.41L17.7 20.06c1.3.59 2.76.94 4.3.94 5.52 0 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
    </svg>
  ),
  mains: (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
    </svg>
  ),
  seafood: (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2c5.52 0 10 4.48 10 10s-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2zm0 18c4.41 0 8-3.59 8-8s-3.59-8-8-8-8 3.59-8 8 3.59 8 8 8zm-2-13h4v2h-4zm0 4h4v2h-4z" />
    </svg>
  ),
  pasta: (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M3 13h2v8H3zm4-8h2v16H7zm4-2h2v18h-2zm4 4h2v14h-2zm4-4h2v18h-2z" />
    </svg>
  ),
  desserts: (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2c5.52 0 10 4.48 10 10s-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2zm0 2c-4.41 0-8 3.59-8 8s3.59 8 8 8 8-3.59 8-8-3.59-8-8-8zm0 3c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5z" />
    </svg>
  ),
  beverages: (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M3 13h2v8H3zm4-8h2v16H7zm4-2h2v18h-2zm4 4h2v14h-2zm4-4h2v18h-2z" />
    </svg>
  ),
  breakfast: (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
    </svg>
  ),
  soups: (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2c5.52 0 10 4.48 10 10s-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2zm0 2c-4.41 0-8 3.59-8 8s3.59 8 8 8 8-3.59 8-8-3.59-8-8-8z" />
    </svg>
  ),
  sandwiches: (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z" />
    </svg>
  ),
  vegetarian: (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
    </svg>
  ),
};

type IconKey = keyof typeof CategoryIcons;

const iconOptions: { key: IconKey; label: string }[] = [
  { key: 'appetizers', label: 'Appetizers' },
  { key: 'salads', label: 'Salads' },
  { key: 'mains', label: 'Main Courses' },
  { key: 'seafood', label: 'Seafood' },
  { key: 'pasta', label: 'Pasta' },
  { key: 'desserts', label: 'Desserts' },
  { key: 'beverages', label: 'Beverages' },
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'soups', label: 'Soups' },
  { key: 'sandwiches', label: 'Sandwiches' },
];

const colorOptions = [
  { name: 'Amber', value: 'bg-orange-50' },
  { name: 'Green', value: 'bg-orange-50' },
  { name: 'Red', value: 'bg-red-50' },
  { name: 'Blue', value: 'bg-orange-50' },
  { name: 'Yellow', value: 'bg-orange-50' },
  { name: 'Pink', value: 'bg-orange-50' },
  { name: 'Cyan', value: 'bg-orange-50' },
  { name: 'Purple', value: 'bg-orange-50' },
  { name: 'Orange', value: 'bg-orange-50' },
  { name: 'Indigo', value: 'bg-orange-50' },
];

const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
  isOpen,
  categoryForm,
  onFormChange,
  onSubmit,
  onCancel,
  isEdit = false,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-8 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            {isEdit ? 'Edit Category' : 'Create New Category'}
          </h2>
          <p className="text-gray-600">
            {isEdit
              ? 'Update your category details'
              : 'Add a new category to organize your menu items'}
          </p>
        </div>

        {/* Form */}
        <div className="space-y-8">
          {/* Name and Description */}
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-3">
                Category Name
              </label>
              <input
                type="text"
                placeholder="e.g., Appetizers, Main Courses"
                value={categoryForm.name || ''}
                onChange={(e) =>
                  onFormChange({ ...categoryForm, name: e.target.value })
                }
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all placeholder-gray-400"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-900 mb-3">
                Description
              </label>
              <textarea
                placeholder="Describe this category (optional)"
                rows={3}
                value={categoryForm.description || ''}
                onChange={(e) =>
                  onFormChange({ ...categoryForm, description: e.target.value })
                }
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all placeholder-gray-400 resize-none"
              />
            </div>
          </div>

          {/* Icon Selection */}
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-4">
              Select Icon
            </label>
            <div className="bg-gray-50 rounded-xl p-6">
              <div className="grid grid-cols-5 gap-3">
                {iconOptions.map((option) => (
                  <button
                    key={option.key}
                    onClick={() =>
                      onFormChange({ ...categoryForm, icon: option.key })
                    }
                    className={clsx(
                      'p-4 rounded-xl transition-all duration-200 border-2 flex flex-col items-center justify-center gap-2',
                      categoryForm.icon === option.key
                        ? 'bg-primary-600 border-primary-700 text-white shadow-lg scale-110'
                        : 'bg-white border-gray-300 text-gray-700 hover:border-primary-400'
                    )}
                    title={option.label}
                  >
                    <div className="text-2xl">
                      {CategoryIcons[option.key]}
                    </div>
                    <span className="text-xs font-semibold text-center line-clamp-1">
                      {option.label.split(' ')[0]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Color Selection */}
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-4">
              Select Color Theme
            </label>
            <div className="bg-gray-50 rounded-xl p-6">
              <div className="grid grid-cols-5 gap-3">
                {colorOptions.map((color) => (
                  <button
                    key={color.value}
                    onClick={() =>
                      onFormChange({ ...categoryForm, color: color.value })
                    }
                    className={clsx(
                      'h-16 rounded-xl transition-all duration-200 border-3 shadow-sm hover:shadow-md',
                      color.value,
                      categoryForm.color === color.value
                        ? 'border-gray-900 scale-105'
                        : 'border-gray-300'
                    )}
                    title={color.name}
                  >
                    <span className="text-xs font-semibold text-gray-700">
                      {color.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Preview */}
          {categoryForm.icon && (
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-3">
                Preview
              </label>
              <div className={clsx(
                'p-6 rounded-xl border-l-4 border-primary-600',
                categoryForm.color || 'bg-orange-50'
              )}>
                <div className="flex items-start gap-4">
                  <div className="text-5xl">
                    {CategoryIcons[categoryForm.icon as IconKey]}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-gray-900">
                      {categoryForm.name || 'Category Name'}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {categoryForm.description || 'Category description...'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-8 pt-8 border-t border-gray-200">
          <button
            onClick={onSubmit}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-600 to-orange-700 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-bold text-lg hover:scale-105 active:scale-95"
          >
            {isEdit ? 'Update Category' : 'Create Category'}
          </button>
          <button
            onClick={onCancel}
            className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-all duration-200 font-bold text-lg hover:scale-105 active:scale-95"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default CategoryFormModal;
