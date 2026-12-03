import React, { useState } from 'react';
import { useMenuContext } from '../contexts/MenuContext';
import { ElopiaLogo } from '../components/ElopiaLogo';
import elopiaLogoPng from '../assets/elopia-logo.png';

interface MenuCategory {
  id: string;
  name: string;
  icon: string;
}

const MenuManagementPage: React.FC = () => {
  const { items, loading, addItem, deleteItem, updateItem } = useMenuContext();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formData, setFormData] = useState<any>({});
  const [saving, setSaving] = useState(false);

  const menuCategories: MenuCategory[] = [
    { id: 'hot-drink', name: 'Hot Drink', icon: '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"/><path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-1 1v6.05A2.5 2.5 0 0115.95 16H17a1 1 0 001-1V8a1 1 0 00-1-1h-3z"/></svg>' },
    { id: 'ice-drink', name: 'Ice Drink', icon: '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2H6zm1 2a1 1 0 000 2h6a1 1 0 100-2H7zm6 7a1 1 0 011 1v3a1 1 0 11-2 0v-3a1 1 0 011-1zm-3 3a1 1 0 100 2h.01a1 1 0 100-2H10zm-4 1a1 1 0 011-1h.01a1 1 0 110 2H7a1 1 0 01-1-1zm1-4a1 1 0 100 2h.01a1 1 0 100-2H7zm2 1a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1zm4-4a1 1 0 100 2h.01a1 1 0 100-2H13zM9 9a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1zM7 8a1 1 0 000 2h.01a1 1 0 000-2H7z" clipRule="evenodd"/></svg>' },
    { id: 'juice', name: 'Juice', icon: '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V5zm11 1H6v8l4 2 4-2V6z" clipRule="evenodd"/></svg>' },
    { id: 'food', name: 'Food', icon: '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/></svg>' },
    { id: 'soft-drink', name: 'Soft Drink', icon: '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2H6zm1 2a1 1 0 000 2h6a1 1 0 100-2H7zm6 7a1 1 0 011 1v3a1 1 0 11-2 0v-3a1 1 0 011-1zm-3 3a1 1 0 100 2 1 1 0 000-2zm-4 1a1 1 0 112 0 1 1 0 01-2 0zm1-5a1 1 0 100 2 1 1 0 000-2zm3 1a1 1 0 112 0 1 1 0 01-2 0z" clipRule="evenodd"/></svg>' },
    { id: 'extra', name: 'Extra', icon: '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10 3.5a1.5 1.5 0 013 0V4a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-.5a1.5 1.5 0 000 3h.5a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-.5a1.5 1.5 0 00-3 0v.5a1 1 0 01-1 1H6a1 1 0 01-1-1v-3a1 1 0 00-1-1h-.5a1.5 1.5 0 010-3H4a1 1 0 001-1V6a1 1 0 011-1h3a1 1 0 001-1v-.5z"/></svg>' },
    { id: 'coffee-powder', name: 'Coffee Powder', icon: '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm3.293 1.293a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414-1.414L7.586 10 5.293 7.707a1 1 0 010-1.414zM11 12a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/></svg>' },
    { id: 'traditional', name: 'Traditional', icon: '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z"/></svg>' },
  ];

  const handleAddItem = () => {
    if (!selectedCategory) {
      alert('Please select a category first');
      return;
    }
    setEditingItemId(null);
    setShowForm(true);
    setFormData({ categoryId: selectedCategory, price: 0, image: elopiaLogoPng });
  };

  const handleEditItem = (item: any) => {
    setEditingItemId(item.id);
    setShowForm(true);
    setFormData({
      categoryId: item.categoryId,
      name: item.name,
      description: item.description,
      price: item.price,
      options: item.options || '', // 🔥 NEW: Load options when editing
    });
  };

  const handleFormChange = (field: string, value: any) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleSaveItem = async () => {
    if (!formData.name || !formData.price) {
      alert('Please fill in all required fields');
      return;
    }

    setSaving(true);

    try {
      if (editingItemId) {
        // Update existing item
        console.log('[MenuManagement] Updating item:', editingItemId);
        await updateItem(editingItemId, {
          name: formData.name,
          description: formData.description,
          price: formData.price,
          options: formData.options || '', // 🔥 NEW: Update options
        });
        alert(`${formData.name} updated successfully!`);
      } else {
        // Add new item
        const newItem = {
          id: `item-${Date.now()}`,
          categoryId: selectedCategory || '',
          name: formData.name,
          description: formData.description,
          price: formData.price,
          options: formData.options || '', // 🔥 NEW: Save options
        };

        console.log('[MenuManagement] Adding new item:', newItem);
        await addItem(newItem);
        alert(`${newItem.name} added successfully!`);
      }

      setShowForm(false);
      setEditingItemId(null);
      setFormData({});
    } catch (error) {
      console.error('[MenuManagement] Error saving item:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingItemId(null);
    setFormData({});
  };

  const handleDeleteItem = async (itemId: string) => {
    if (confirm('Delete this item?')) {
      console.log('[MenuManagement] Deleting item:', itemId);
      await deleteItem(itemId);
    }
  };

  const filteredItems = selectedCategory
    ? items.filter(item => item.categoryId === selectedCategory)
    : items;

  const getCategory = (categoryId: string) => {
    return menuCategories.find(cat => cat.id === categoryId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 pb-24">
      <div className="w-full px-4 py-6 lg:px-8">{/* HEADER - Professional with Centered Title */}
        <div className="mb-4 lg:mb-6">
          <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100 lg:p-5 lg:rounded-2xl">
            <div className="flex items-center justify-between gap-3">
              {/* ELOPIA Logo - Left */}
              <div className="flex-shrink-0">
                <ElopiaLogo size="md" showGlow />
              </div>
              {/* Title - Center */}
              <div className="flex-1 text-center">
                <h1 className="text-xl font-black bg-gradient-to-r from-orange-600 to-orange-600 bg-clip-text text-transparent lg:text-3xl">
                  Menu Management
                </h1>
                <p className="text-xs text-gray-600 font-medium lg:text-sm">ELOPIA Coffee - Add & manage menu</p>
              </div>
              {/* Icon - Right */}
              <div className="p-2.5 bg-gradient-to-br from-orange-600 to-orange-700 rounded-xl lg:p-3 shadow-lg flex-shrink-0">
                <svg className="w-6 h-6 text-white lg:w-7 lg:h-7" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-4 lg:mb-8 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            placeholder="Search menu items..."
            className="w-full pl-10 pr-3 py-2.5 lg:px-5 lg:py-4 lg:pl-12 border-2 border-gray-300 rounded-lg lg:rounded-xl focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all shadow-sm text-sm lg:text-lg font-medium"
          />
        </div>

        {/* Category Buttons */}
        <div className="mb-5 lg:mb-8 flex gap-2 lg:gap-3 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-4 py-2 lg:px-8 lg:py-3.5 rounded-lg lg:rounded-xl text-xs lg:text-base font-bold whitespace-nowrap transition-all shadow-sm lg:shadow-md hover:shadow-lg ${
              selectedCategory === null
                ? 'bg-gradient-to-r from-orange-600 to-orange-700 text-white'
                : 'bg-white text-gray-700 border-2 border-gray-300 hover:border-orange-400 hover:bg-orange-50'
            }`}
          >
            All
          </button>
          {menuCategories.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={`px-4 py-2 lg:px-8 lg:py-3.5 rounded-lg lg:rounded-xl text-xs lg:text-base font-bold whitespace-nowrap transition-all shadow-sm lg:shadow-md hover:shadow-lg flex items-center gap-1.5 lg:gap-2 ${
                selectedCategory === category.id
                  ? 'bg-gradient-to-r from-orange-600 to-orange-700 text-white'
                  : 'bg-white text-gray-700 border-2 border-gray-300 hover:border-orange-400 hover:bg-orange-50'
              }`}
            >
              <span className="inline-flex" dangerouslySetInnerHTML={{ __html: category.icon }} />
              {category.name}
            </button>
          ))}
        </div>

        {/* Stats Cards - Professional & Compact */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 lg:gap-4 mb-4 lg:mb-6">
          <div className="bg-white rounded-lg lg:rounded-xl p-3 lg:p-5 border border-orange-200 lg:border-2 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-1.5 lg:mb-2">
              <p className="text-gray-600 text-xs font-bold uppercase">Items</p>
              <div className="w-7 h-7 lg:w-10 lg:h-10 bg-orange-600 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 lg:w-5 lg:h-5 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/></svg>
              </div>
            </div>
            <p className="text-xl lg:text-3xl font-black text-orange-600">{items.length}</p>
          </div>
          <div className="bg-white rounded-lg lg:rounded-xl p-3 lg:p-5 border border-orange-200 lg:border-2 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-1.5 lg:mb-2">
              <p className="text-gray-600 text-xs font-bold uppercase">Category</p>
              <div className="w-7 h-7 lg:w-10 lg:h-10 bg-orange-600 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 lg:w-5 lg:h-5 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"/></svg>
              </div>
            </div>
            <p className="text-base lg:text-2xl font-black text-orange-600 truncate">
              {selectedCategory ? getCategory(selectedCategory)?.name : 'All'}
            </p>
          </div>
          <div className="bg-white rounded-lg lg:rounded-xl p-3 lg:p-5 border border-orange-200 lg:border-2 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-1.5 lg:mb-2">
              <p className="text-gray-600 text-xs font-bold uppercase">In Category</p>
              <div className="w-7 h-7 lg:w-10 lg:h-10 bg-orange-600 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 lg:w-5 lg:h-5 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
              </div>
            </div>
            <p className="text-xl lg:text-3xl font-black text-orange-600">{filteredItems.length}</p>
          </div>
          <div className="bg-white rounded-lg lg:rounded-xl p-3 lg:p-5 border border-orange-200 lg:border-2 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-1.5 lg:mb-2">
              <p className="text-gray-600 text-xs font-bold uppercase">Total</p>
              <div className="w-7 h-7 lg:w-10 lg:h-10 bg-orange-600 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 lg:w-5 lg:h-5 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"/></svg>
              </div>
            </div>
            <p className="text-base lg:text-2xl font-black text-orange-600">
              {filteredItems.reduce((sum, item) => sum + item.price, 0).toFixed(0)} ብር
            </p>
          </div>
        </div>

        {/* Add Item Button - Professional & Compact */}
        {!showForm && (
          <div className="flex justify-end mb-4 lg:mb-6">
            <button
              onClick={handleAddItem}
              className="inline-flex items-center gap-1.5 px-4 py-2 lg:px-5 lg:py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-lg transition-all shadow-sm hover:shadow-md text-sm lg:text-base"
            >
              <span className="text-lg lg:text-xl">+</span>
              <span>Add Item</span>
            </button>
          </div>
        )}

        {/* Add/Edit Item Form - Professional */}
        {showForm && (
          <div className="mb-6 lg:mb-8 p-4 lg:p-8 bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl lg:rounded-2xl border-2 border-orange-300 shadow-lg lg:shadow-xl">
            <h2 className="text-lg lg:text-3xl font-black text-gray-900 mb-4 lg:mb-6">
              {editingItemId ? 'Edit Item' : `Add Item to ${selectedCategory ? getCategory(selectedCategory)?.name : 'Category'}`}
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 lg:gap-6 mb-4 lg:mb-6">
              <div>
                <label className="block text-xs lg:text-base font-bold text-gray-900 mb-2 lg:mb-3">Item Name *</label>
                <input
                  type="text"
                  placeholder="e.g., Espresso"
                  value={formData.name || ''}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                  className="w-full px-3 py-2 lg:px-5 lg:py-4 border-2 border-gray-300 rounded-lg lg:rounded-xl focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-100 transition-all text-sm lg:text-lg font-medium shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs lg:text-base font-bold text-gray-900 mb-2 lg:mb-3">Description</label>
                <input
                  type="text"
                  placeholder="e.g., Strong black coffee"
                  value={formData.description || ''}
                  onChange={(e) => handleFormChange('description', e.target.value)}
                  className="w-full px-3 py-2 lg:px-5 lg:py-4 border-2 border-gray-300 rounded-lg lg:rounded-xl focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-100 transition-all text-sm lg:text-lg font-medium shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs lg:text-base font-bold text-gray-900 mb-2 lg:mb-3">Price (ብር) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={formData.price || ''}
                  onChange={(e) => handleFormChange('price', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 lg:px-5 lg:py-4 border-2 border-gray-300 rounded-lg lg:rounded-xl focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-100 transition-all text-sm lg:text-lg font-medium shadow-sm"
                />
              </div>
            </div>

            {/* 🔥 NEW: Customer Options Field */}
            <div className="mb-4 lg:mb-6">
              <label className="block text-xs lg:text-base font-bold text-gray-900 mb-2 lg:mb-3">
                Customer Options (Optional)
                <span className="text-gray-500 font-normal text-xs lg:text-sm ml-2">
                  Add dropdown options separated by commas
                </span>
              </label>
              <input
                type="text"
                placeholder="e.g., White, Medium, Black"
                value={formData.options || ''}
                onChange={(e) => handleFormChange('options', e.target.value)}
                className="w-full px-3 py-2 lg:px-5 lg:py-4 border-2 border-gray-300 rounded-lg lg:rounded-xl focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-100 transition-all text-sm lg:text-lg font-medium shadow-sm"
              />
              <p className="text-xs text-gray-600 mt-1.5 lg:mt-2">
                💡 Example: For "Macciato" enter: <strong>White, Medium, Black</strong>
                <br />
                Waiters will see a dropdown to select customer's choice when ordering
              </p>
            </div>

            <div className="flex gap-3 lg:gap-4">
              <button
                onClick={handleSaveItem}
                disabled={saving}
                className="flex-1 px-4 py-3 lg:py-5 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white font-bold rounded-lg lg:rounded-xl transition-all shadow-md lg:shadow-lg hover:shadow-xl text-sm lg:text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : (editingItemId ? 'Update' : 'Save')}
              </button>
              <button
                onClick={handleCancelForm}
                className="flex-1 px-4 py-3 lg:py-5 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white font-bold rounded-lg lg:rounded-xl transition-all shadow-md lg:shadow-lg hover:shadow-xl text-sm lg:text-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Items Display - Professional */}
        {filteredItems.length > 0 ? (
          <div className="space-y-3 lg:space-y-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white p-3 lg:p-6 rounded-xl lg:rounded-2xl border border-gray-200 lg:border-2 shadow-md lg:shadow-lg hover:shadow-xl transition-all flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4"
              >
                {/* ELOPIA Logo Display - FULLY MAXIMIZED with Luxury Shadow - No Orange Frame */}
                <div className="flex-shrink-0 w-48 h-36 lg:w-56 lg:h-40">
                  <div className="w-full h-full bg-white rounded-2xl shadow-2xl flex items-center justify-center p-4 border border-gray-100">
                    <ElopiaLogo size="xl" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-black text-gray-900 text-base lg:text-2xl">{item.name}</h3>
                  {item.description && (
                    <p className="text-xs lg:text-base text-gray-600 mt-1 lg:mt-2 font-medium">{item.description}</p>
                  )}
                  {/* 🔥 NEW: Show options if available */}
                  {item.options && item.options.trim() && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <svg className="w-4 h-4 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                      <span className="text-xs lg:text-sm text-gray-700 font-semibold">
                        Options: <span className="text-orange-600">{item.options}</span>
                      </span>
                    </div>
                  )}
                  <div className="mt-2 lg:mt-3 inline-flex items-center gap-1.5 lg:gap-2 px-2 py-1 lg:px-3 lg:py-1.5 bg-gradient-to-r from-orange-100 to-orange-100 rounded-lg border border-orange-200">
                    <span className="inline-flex" dangerouslySetInnerHTML={{ __html: getCategory(item.categoryId)?.icon || '' }} />
                    <p className="text-xs lg:text-sm text-orange-700 font-bold">
                      {getCategory(item.categoryId)?.name}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 lg:gap-4 lg:ml-4 lg:flex-shrink-0">
                  <div className="text-center bg-gradient-to-br from-orange-50 to-orange-100 px-3 py-2 lg:px-5 lg:py-3 rounded-lg lg:rounded-xl border border-orange-200 lg:border-2 shadow-sm lg:shadow-md">
                    <p className="text-xs lg:text-sm text-orange-700 font-bold uppercase tracking-wide">Price</p>
                    <p className="font-black text-lg lg:text-3xl text-orange-600 mt-0.5 lg:mt-1">{item.price.toFixed(2)} ብር</p>
                  </div>
                  <button
                    onClick={() => handleEditItem(item)}
                    className="px-2.5 py-1.5 lg:px-4 lg:py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-bold text-xs lg:text-sm transition-all whitespace-nowrap shadow-sm hover:shadow-md"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    className="px-2.5 py-1.5 lg:px-4 lg:py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-lg font-bold text-xs lg:text-sm transition-all whitespace-nowrap shadow-sm hover:shadow-md"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 lg:py-24 bg-white rounded-xl lg:rounded-2xl border-2 border-dashed border-gray-300 shadow-md lg:shadow-lg">
            <div className="flex justify-center mb-3 lg:mb-4"><svg className="w-16 h-16 lg:w-24 lg:h-24 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"/></svg></div>
            <p className="text-gray-700 font-bold text-base lg:text-2xl mb-1 lg:mb-2">
              {selectedCategory ? 'No items in this category' : 'No items yet'}
            </p>
            <p className="text-sm lg:text-lg text-gray-500 font-medium">Click "Add New Item" to create one</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MenuManagementPage;
