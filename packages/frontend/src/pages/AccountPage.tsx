import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { userAPI } from '../services/api';
import SystemLogo from '../components/SystemLogo';
import { ElopiaLogo } from '../components/ElopiaLogo';

interface User {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  password: string;
  role: 'admin' | 'waiter' | 'kitchen' | 'finance' | 'cashier';
  assignedKitchen?: 'kitchen1' | 'kitchen2';
  status: 'active' | 'suspended';
  createdAt: string;
}

interface FormData {
  username: string;
  firstName: string;
  lastName: string;
  password: string;
  verifyPassword: string;
  role: 'admin' | 'waiter' | 'kitchen' | 'finance' | 'cashier';
  assignedKitchen?: 'kitchen1' | 'kitchen2';
}

const AccountPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>({
    username: '',
    firstName: '',
    lastName: '',
    password: '',
    verifyPassword: '',
    role: 'waiter',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [showPassword, setShowPassword] = useState(false);
  const [showVerifyPassword, setShowVerifyPassword] = useState(false);
  
  // 🔥 NEW: Track which user passwords are visible in the table
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());
  
  const togglePasswordVisibility = (userId: string) => {
    setVisiblePasswords(prev => {
      const newSet = new Set(prev);
      if (newSet.has(userId)) {
        newSet.delete(userId);
      } else {
        newSet.add(userId);
      }
      return newSet;
    });
  };

  const roleNavigation: Record<string, string[]> = {
    admin: ['Dashboard', 'Waiter', 'Tables', 'Menu', 'Orders', 'Kitchen', 'Finance', 'Account'],
    waiter: ['Waiter'],
    kitchen: ['Kitchen'],
    finance: ['Finance'],
    cashier: ['Cashier'],
  };

  // Load users from backend
  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setApiError(null);
      const response = await userAPI.getAll();
      
      console.log('Full response:', response);
      console.log('response.data:', response.data);
      
      // The API returns: response.data = {success: true, data: [...]}
      // So we need response.data.data to get the array
      let userData: any[] = [];
      
      if (response.data?.data && Array.isArray(response.data.data)) {
        userData = response.data.data;
      } else if (Array.isArray(response.data)) {
        userData = response.data;
      } else {
        console.error('Unexpected response structure:', response);
        throw new Error('Invalid response format from server');
      }
      
      setUsers(
        userData.map((u: any) => {
          console.log(`🔥🔥 [ACCOUNT] User ${u.username}: password from API = "${u.password}"`);
          return {
            id: u._id || u.id,
            username: u.username,
            firstName: u.firstName || u.first_name || '',
            lastName: u.lastName || u.last_name || '',
            password: u.password || '••••••••', // 🔥 Show password if available, masked by default
            role: u.role,
            status: u.status === 'active' ? 'active' : 'suspended',
            assignedKitchen: u.assignedKitchen || u.assigned_kitchen || undefined,
            createdAt: u.createdAt || u.created_at ? new Date(u.createdAt || u.created_at).toISOString().split('T')[0] : 'N/A',
          };
        })
      );
      
      console.log('🔥 [ACCOUNT] Loaded users with passwords and kitchen assignments:', userData.map(u => ({ 
        name: u.firstName, 
        role: u.role, 
        password: u.password,
        assignedKitchen: u.assignedKitchen || u.assigned_kitchen 
      })));
    } catch (error: any) {
      console.error('Failed to load users:', error);
      setApiError('Failed to load users: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = () => {
    setEditingId(null);
    setFormData({
      username: '',
      firstName: '',
      lastName: '',
      password: '',
      verifyPassword: '',
      role: 'waiter',
      assignedKitchen: undefined,
    });
    setFormErrors({});
    setShowPassword(false);
    setShowVerifyPassword(false);
    setShowModal(true);
  };

  const handleEditUser = (selectedUser: User) => {
    setEditingId(selectedUser.id);
    setFormData({
      username: selectedUser.username,
      firstName: selectedUser.firstName,
      lastName: selectedUser.lastName,
      password: '', // Leave empty - user can change if needed
      verifyPassword: '',
      role: selectedUser.role,
      assignedKitchen: selectedUser.assignedKitchen,
    });
    setFormErrors({});
    setShowPassword(false);
    setShowVerifyPassword(false);
    setShowModal(true);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.username.trim()) errors.username = 'Username is required';
    if (!formData.firstName.trim()) errors.firstName = 'First Name is required';
    if (!formData.lastName.trim()) errors.lastName = 'Last Name is required';
    if (!editingId && !formData.password) errors.password = 'Password is required';
    if (!editingId && formData.password !== formData.verifyPassword)
      errors.verifyPassword = 'Passwords do not match';
    if (editingId && formData.password && formData.password !== formData.verifyPassword)
      errors.verifyPassword = 'Passwords do not match';
    // Require kitchen selection for kitchen role
    if (formData.role === 'kitchen' && !formData.assignedKitchen)
      errors.assignedKitchen = 'Please select 1st Kitchen or 2nd Kitchen';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateOrUpdateAccount = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);
      setApiError(null);

      if (editingId) {
        // Update existing user
        const updateData: any = {
          firstName: formData.firstName,
          lastName: formData.lastName,
          role: formData.role,
        };
        // Only send password if it was changed
        if (formData.password) {
          updateData.password = formData.password;
        }
        // Include assignedKitchen if role is kitchen
        if (formData.role === 'kitchen') {
          updateData.assignedKitchen = formData.assignedKitchen;
          console.log('🔥 [ACCOUNT] Updating KITCHEN user, assignedKitchen:', updateData.assignedKitchen);
        }
        await userAPI.update(editingId, updateData);
      } else {
        // Create new user
        const createData: any = {
          username: formData.username,
          firstName: formData.firstName,
          lastName: formData.lastName,
          role: formData.role,
          password: formData.password,
        };
        // Include assignedKitchen if role is kitchen
        if (formData.role === 'kitchen') {
          createData.assignedKitchen = formData.assignedKitchen;
          console.log('🔥 [ACCOUNT] Creating KITCHEN user with assignment:', createData.assignedKitchen);
        }
        console.log('🔥 [ACCOUNT] Full create data:', JSON.stringify(createData));
        await userAPI.create(createData);
      }

      setShowModal(false);
      await loadUsers();
    } catch (error: any) {
      console.error('Failed to save user:', error);
      const errorMessage = error.response?.data?.error || 'Failed to save user. Please try again.';
      setApiError(errorMessage);
      setFormErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this account?')) {
      try {
        setLoading(true);
        setApiError(null);
        await userAPI.delete(id);
        await loadUsers();
      } catch (error: any) {
        console.error('Failed to delete user:', error);
        setApiError('Failed to delete user');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSuspendUser = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    const actionText = newStatus === 'suspended' ? 'suspend' : 'activate';
    
    if (!window.confirm(`Are you sure you want to ${actionText} this user?`)) {
      return;
    }

    try {
      setLoading(true);
      setApiError(null);
      
      console.log(`Updating user ${id} from ${currentStatus} to ${newStatus}`);
      
      const response = await userAPI.update(id, {
        status: newStatus,
      });
      
      console.log('Update response:', response);
      
      await loadUsers();
      
      // Show success message
      alert(`User ${newStatus === 'suspended' ? 'suspended' : 'activated'} successfully!`);
    } catch (error: any) {
      console.error('Failed to update user status:', error);
      console.error('Error details:', error.response?.data);
      setApiError(error.response?.data?.error || 'Failed to update user status');
      alert(`Error: ${error.response?.data?.error || 'Failed to update user status'}`);
    } finally {
      setLoading(false);
    }
  };

  const getRoleColor = (role: string) => {
    const colors: Record<string, { bg: string; text: string; border: string }> = {
      admin: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
      waiter: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
      kitchen: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
      finance: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
      cashier: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
    };
    return colors[role] || colors.waiter;
  };

  const getStatusColor = (status: string) => {
    return status === 'active'
      ? { bg: 'bg-orange-100', text: 'text-orange-700', indicator: 'bg-orange-500' }
      : { bg: 'bg-red-100', text: 'text-red-700', indicator: 'bg-red-500' };
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50 to-slate-50 pb-24">
      <div className="max-w-7xl mx-auto px-2 lg:px-4">
        {/* 🏆 ELOPIA COFFEE - Professional Header */}
        <div className="py-3 lg:py-6 mb-3 lg:mb-6 border-b border-gray-200">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 lg:p-4 lg:rounded-xl">
            <div className="flex items-center justify-between gap-3">
              {/* ELOPIA Logo + Title */}
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <ElopiaLogo size="md" showGlow />
                <div className="flex-1 min-w-0">
                  <h1 className="text-xl font-bold bg-gradient-to-r from-orange-600 to-orange-600 bg-clip-text text-transparent lg:text-3xl">Account Management</h1>
                  <p className="text-xs text-gray-600 lg:text-sm">ELOPIA Coffee - Staff Management</p>
                </div>
              </div>
              <button
                onClick={handleOpenModal}
                className="px-4 py-2.5 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white font-bold text-sm rounded-lg shadow-sm transition-all flex-shrink-0 lg:px-4 lg:py-2 lg:text-sm"
              >
                + New
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4 lg:gap-4 lg:mb-6">
          <div className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-xl p-4 border border-gray-200 shadow-sm lg:p-3 lg:rounded-xl">
            <p className="text-gray-600 text-xs font-bold uppercase lg:text-xs">Total</p>
            <p className="text-2xl font-bold text-gray-900 mt-1 lg:text-3xl lg:mt-1">{users.length}</p>
          </div>
          <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-4 border border-orange-200 shadow-sm lg:p-3 lg:rounded-xl">
            <p className="text-orange-700 text-xs font-bold uppercase lg:text-xs">Active</p>
            <p className="text-2xl font-bold text-orange-600 mt-1 lg:text-3xl lg:mt-1">
              {users.filter((u) => u.status === 'active').length}
            </p>
          </div>
          <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-4 border border-red-200 shadow-sm lg:p-3 lg:rounded-xl">
            <p className="text-red-700 text-xs font-bold uppercase lg:text-xs">Suspended</p>
            <p className="text-2xl font-bold text-red-600 mt-1 lg:text-3xl lg:mt-1">
              {users.filter((u) => u.status === 'suspended').length}
            </p>
          </div>
          <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-xl p-4 border border-orange-200 shadow-sm lg:p-3 lg:rounded-xl">
            <p className="text-orange-700 text-xs font-bold uppercase lg:text-xs">Admins</p>
            <p className="text-2xl font-bold text-orange-600 mt-1 lg:text-3xl lg:mt-1">
              {users.filter((u) => u.role === 'admin').length}
            </p>
          </div>
        </div>

        {/* API Error Alert */}
        {apiError && (
          <div className="mb-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm lg:mb-4 lg:p-3 lg:text-sm">
            {apiError}
          </div>
        )}

        {/* Accounts Display - Responsive Cards */}
        <div>
          <p className="text-sm font-bold text-gray-900 uppercase tracking-widest mb-3 lg:text-sm lg:mb-3">Staff Accounts</p>

          {/* Desktop Table View */}
          <div className="hidden lg:block bg-white rounded-2xl border-2 border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-100 bg-gray-50">
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase">Name</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase">Username</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase">Password</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase">Role</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase">Created</th>
                    <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const roleColor = getRoleColor(u.role);
                    const statusColor = getStatusColor(u.status);
                    return (
                      <tr key={u.id} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-bold text-gray-900">{u.firstName} {u.lastName}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-600">{u.username}</p>
                        </td>
                        {/* 🔥 PROFESSIONAL: Password column with elegant show/hide toggle */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <code className={`text-sm font-mono px-3 py-1.5 rounded-lg border-2 transition-all ${
                              visiblePasswords.has(u.id) 
                                ? 'bg-orange-50 border-orange-300 text-gray-900' 
                                : 'bg-gray-100 border-gray-300 text-gray-400'
                            }`}>
                              {visiblePasswords.has(u.id) ? u.password : '••••••••'}
                            </code>
                            <button
                              onClick={() => togglePasswordVisibility(u.id)}
                              className={`p-2 rounded-lg transition-all transform active:scale-95 font-semibold text-xs flex items-center gap-1.5 shadow-sm ${
                                visiblePasswords.has(u.id)
                                  ? 'bg-orange-100 hover:bg-orange-200 text-orange-700 border border-orange-300'
                                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300'
                              }`}
                              title={visiblePasswords.has(u.id) ? 'Hide password' : 'Show password'}
                            >
                              {visiblePasswords.has(u.id) ? (
                                <>
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                  </svg>
                                  <span className="hidden sm:inline">Hide</span>
                                </>
                              ) : (
                                <>
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                  </svg>
                                  <span className="hidden sm:inline">Show</span>
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${
                              u.role === 'kitchen' && u.assignedKitchen === 'kitchen2'
                                ? 'bg-purple-100 text-purple-700'
                                : roleColor.bg + ' ' + roleColor.text
                            }`}
                          >
                            <div className="w-2 h-2 rounded-full bg-current"></div>
                            {u.role === 'kitchen' && u.assignedKitchen
                              ? (u.assignedKitchen === 'kitchen1' ? '1st Kitchen' : '2nd Kitchen')
                              : (u.role.charAt(0).toUpperCase() + u.role.slice(1))
                            }
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${statusColor.bg} ${statusColor.text}`}
                          >
                            <div className={`w-2 h-2 rounded-full ${statusColor.indicator}`}></div>
                            {u.status.charAt(0).toUpperCase() + u.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-600">{u.createdAt}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleEditUser(u)}
                              disabled={loading}
                              className="px-3 py-1 bg-orange-100 hover:bg-orange-200 text-orange-700 font-bold rounded-lg transition-all text-xs disabled:opacity-50"
                            >
                              Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Card View */}
          <div className="lg:hidden space-y-4">
            {users.map((u) => {
              const roleColor = getRoleColor(u.role);
              const statusColor = getStatusColor(u.status);
              return (
                <div key={u.id} className="bg-white rounded-xl border-2 border-gray-100 shadow-sm p-4 hover:shadow-lg transition-all">
                  {/* Card Header - Name and Status */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-gray-900 truncate">{u.firstName} {u.lastName}</h3>
                      <p className="text-sm text-gray-600 mt-1 truncate">@{u.username}</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold ${statusColor.bg} ${statusColor.text} flex-shrink-0 ml-2`}
                    >
                      <div className={`w-2 h-2 rounded-full ${statusColor.indicator}`}></div>
                      {u.status === 'active' ? 'Active' : 'Suspended'}
                    </span>
                  </div>

                  {/* Card Info Grid */}
                  <div className="grid grid-cols-1 gap-4 mb-4 pb-4 border-b border-gray-200">
                    {/* Password Row - Full Width */}
                    <div>
                      <p className="text-sm font-semibold text-gray-600 uppercase mb-2">Password</p>
                      <div className="flex items-center gap-2">
                        <code className={`flex-1 text-sm font-mono px-3 py-2 rounded-lg border-2 transition-all ${
                          visiblePasswords.has(u.id)
                            ? 'bg-orange-50 border-orange-300 text-gray-900'
                            : 'bg-gray-100 border-gray-300 text-gray-400'
                        }`}>
                          {visiblePasswords.has(u.id) ? u.password : '••••••••'}
                        </code>
                        <button
                          onClick={() => togglePasswordVisibility(u.id)}
                          className={`p-2.5 rounded-lg transition-all transform active:scale-95 font-semibold text-xs flex items-center gap-1.5 shadow-sm ${
                            visiblePasswords.has(u.id)
                              ? 'bg-orange-100 hover:bg-orange-200 text-orange-700 border border-orange-300'
                              : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300'
                          }`}
                        >
                          {visiblePasswords.has(u.id) ? (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>
                    
                    {/* Role and Created Date */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-semibold text-gray-600 uppercase mb-1.5">Role</p>
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-bold ${
                            u.role === 'kitchen' && u.assignedKitchen === 'kitchen2'
                              ? 'bg-purple-100 text-purple-700'
                              : roleColor.bg + ' ' + roleColor.text
                          }`}
                        >
                          <div className="w-2 h-2 rounded-full bg-current"></div>
                          {u.role === 'kitchen' && u.assignedKitchen 
                            ? (u.assignedKitchen === 'kitchen1' ? '1st Kitchen' : '2nd Kitchen')
                            : (u.role === 'kitchen' ? 'Kitchen' : u.role.charAt(0).toUpperCase() + u.role.slice(1))
                          }
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-600 uppercase mb-1.5">Created</p>
                        <p className="text-sm font-semibold text-gray-900">{u.createdAt}</p>
                      </div>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditUser(u)}
                      disabled={loading}
                      className="flex-1 px-3 py-2.5 bg-orange-100 hover:bg-orange-200 text-orange-700 font-bold rounded-lg text-sm disabled:opacity-50"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Current Session & Logout Section */}
      <div className="max-w-7xl mx-auto px-4 mt-8 lg:mt-12">
        <div className="bg-gradient-to-r from-orange-50 to-orange-50 rounded-2xl border-2 border-orange-200 p-4 lg:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Current User Info */}
            <div>
              <p className="text-xs font-bold text-gray-700 uppercase mb-3">Current User</p>
              <div className="flex items-center gap-3 lg:gap-4">
                <div className="w-12 lg:w-14 h-12 lg:h-14 bg-gradient-to-br from-orange-600 to-orange-700 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                  <svg className="w-6 lg:w-8 h-6 lg:h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-gray-900 text-sm truncate">{user?.firstName} {user?.lastName}</p>
                  <p className="text-xs text-gray-600 mt-1">{user?.role.toUpperCase()}</p>
                </div>
              </div>
            </div>

            {/* Session Info */}
            <div>
              <p className="text-xs font-bold text-gray-700 uppercase mb-3">Session Status</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-orange-500 flex-shrink-0"></div>
                  <span className="text-sm font-semibold text-orange-700">Active Session</span>
                </div>
                <p className="text-xs text-gray-600">Last active: Just now</p>
              </div>
            </div>

            {/* Logout Button */}
            <div className="flex flex-col items-start lg:items-end justify-end">
              <button
                onClick={handleLogout}
                className="w-full lg:w-auto px-4 lg:px-6 py-2 lg:py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-bold text-sm lg:text-base rounded-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center lg:justify-start gap-2"
              >
                <svg className="w-4 lg:w-5 h-4 lg:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Create/Edit Account Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3 lg:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[95vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-orange-600 to-orange-700 px-4 lg:px-8 py-4 lg:py-6 flex items-center justify-between border-b-2 border-orange-500">
              <h2 className="text-xl lg:text-2xl font-bold text-white">
                {editingId ? 'Edit Account' : 'Add New Account'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-white hover:bg-orange-500 p-2 rounded-lg transition-all"
              >
                <svg className="w-5 lg:w-6 h-5 lg:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-4 lg:p-8">
              {/* Error Alert */}
              {Object.keys(formErrors).length > 0 && (
                <div className="mb-4 p-3 lg:p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-lg text-sm">
                  Please fix the errors below
                </div>
              )}

              {/* Form Fields */}
              <div className="space-y-4 lg:space-y-6 mb-6 lg:mb-8">
                {/* Username */}
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">Username</label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    disabled={loading}
                    className={`w-full px-3 lg:px-4 py-2 lg:py-3 border-2 rounded-lg font-medium transition-all text-sm lg:text-base ${
                      formErrors.username
                        ? 'border-red-500 bg-red-50'
                        : 'border-gray-200 bg-white hover:border-gray-300 focus:border-orange-600'
                    } focus:outline-none`}
                    placeholder="Enter username"
                  />
                  {formErrors.username && <p className="text-red-600 text-xs font-bold mt-1">{formErrors.username}</p>}
                </div>

                {/* First Name */}
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">First Name</label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    disabled={loading}
                    className={`w-full px-3 lg:px-4 py-2 lg:py-3 border-2 rounded-lg font-medium transition-all text-sm lg:text-base ${
                      formErrors.firstName
                        ? 'border-red-500 bg-red-50'
                        : 'border-gray-200 bg-white hover:border-gray-300 focus:border-orange-600'
                    } focus:outline-none`}
                    placeholder="Enter first name"
                  />
                  {formErrors.firstName && <p className="text-red-600 text-xs font-bold mt-1">{formErrors.firstName}</p>}
                </div>

                {/* Last Name */}
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">Last Name</label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    disabled={loading}
                    className={`w-full px-3 lg:px-4 py-2 lg:py-3 border-2 rounded-lg font-medium transition-all text-sm lg:text-base ${
                      formErrors.lastName
                        ? 'border-red-500 bg-red-50'
                        : 'border-gray-200 bg-white hover:border-gray-300 focus:border-orange-600'
                    } focus:outline-none`}
                    placeholder="Enter last name"
                  />
                  {formErrors.lastName && <p className="text-red-600 text-xs font-bold mt-1">{formErrors.lastName}</p>}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Password {editingId && <span className="text-xs text-gray-500 font-normal">(Leave blank to keep current)</span>}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      disabled={loading}
                      className={`w-full px-3 lg:px-4 py-2 lg:py-3 pr-11 border-2 rounded-lg font-medium transition-all text-sm lg:text-base ${
                        formErrors.password
                          ? 'border-red-500 bg-red-50'
                          : 'border-gray-200 bg-white hover:border-gray-300 focus:border-orange-600'
                      } focus:outline-none disabled:bg-gray-100 disabled:cursor-not-allowed`}
                      placeholder={editingId ? "Leave blank to keep current password" : "Enter password"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      tabIndex={-1}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-orange-600 transition-colors"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        /* Eye-off icon */
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                      ) : (
                        /* Eye icon */
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {formErrors.password && <p className="text-red-600 text-xs font-bold mt-1">{formErrors.password}</p>}
                </div>

                {/* Verify Password */}
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">Verify Password</label>
                  <div className="relative">
                    <input
                      type={showVerifyPassword ? 'text' : 'password'}
                      value={formData.verifyPassword}
                      onChange={(e) => setFormData({ ...formData, verifyPassword: e.target.value })}
                      disabled={loading}
                      className={`w-full px-3 lg:px-4 py-2 lg:py-3 pr-11 border-2 rounded-lg font-medium transition-all text-sm lg:text-base ${
                        formErrors.verifyPassword
                          ? 'border-red-500 bg-red-50'
                          : 'border-gray-200 bg-white hover:border-gray-300 focus:border-orange-600'
                      } focus:outline-none disabled:bg-gray-100 disabled:cursor-not-allowed`}
                      placeholder={editingId ? "Re-enter new password (if changing)" : "Re-enter password"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowVerifyPassword((v) => !v)}
                      tabIndex={-1}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-orange-600 transition-colors"
                      aria-label={showVerifyPassword ? 'Hide password' : 'Show password'}
                    >
                      {showVerifyPassword ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {formErrors.verifyPassword && (
                    <p className="text-red-600 text-xs font-bold mt-1">{formErrors.verifyPassword}</p>
                  )}
                </div>

                {/* Role Selection */}
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-3">Select Role & Access</label>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
                    {(Object.keys(roleNavigation) as Array<'admin' | 'waiter' | 'kitchen' | 'finance' | 'cashier'>).map(
                      (roleKey) => {
                        const roleColor = getRoleColor(roleKey);
                        return (
                          <button
                            key={roleKey}
                            onClick={() => setFormData({ ...formData, role: roleKey })}
                            className={`p-3 lg:p-4 rounded-xl border-2 text-left transition-all ${
                              formData.role === roleKey
                                ? `${roleColor.bg} ${roleColor.border} border-2 shadow-lg`
                                : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <p className={`font-bold text-sm lg:text-base ${formData.role === roleKey ? roleColor.text : 'text-gray-700'}`}>
                              {roleKey.charAt(0).toUpperCase() + roleKey.slice(1)}
                            </p>
                            <div className="mt-2 space-y-0.5">
                              {roleNavigation[roleKey].map((nav) => (
                                <p key={nav} className="text-xs text-gray-600">
                                  • {nav}
                                </p>
                              ))}
                            </div>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Kitchen Selection - Only show when role is 'kitchen' */}
                {formData.role === 'kitchen' && (
                  <div>
                    <label className="block text-sm font-bold text-gray-900 mb-3">Assigned Kitchen</label>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, assignedKitchen: 'kitchen1' })}
                        className={`p-4 rounded-xl border-2 text-left transition-all ${
                          formData.assignedKitchen === 'kitchen1'
                            ? 'bg-orange-100 border-orange-300 border-2 shadow-lg'
                            : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <p className={`font-bold text-base ${formData.assignedKitchen === 'kitchen1' ? 'text-orange-700' : 'text-gray-700'}`}>
                          1st Kitchen
                        </p>
                        <p className="text-xs text-gray-600 mt-1">Primary kitchen operations</p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, assignedKitchen: 'kitchen2' })}
                        className={`p-4 rounded-xl border-2 text-left transition-all ${
                          formData.assignedKitchen === 'kitchen2'
                            ? 'bg-purple-100 border-purple-300 border-2 shadow-lg'
                            : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <p className={`font-bold text-base ${formData.assignedKitchen === 'kitchen2' ? 'text-purple-700' : 'text-gray-700'}`}>
                          2nd Kitchen
                        </p>
                        <p className="text-xs text-gray-600 mt-1">Secondary kitchen operations</p>
                      </button>
                    </div>
                    {formErrors.assignedKitchen && (
                      <p className="text-red-600 text-sm mt-2 font-semibold">⚠️ {formErrors.assignedKitchen}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Danger Zone - Suspend & Delete (only when editing existing user) */}
              {editingId && (
                <div className="mt-6 pt-6 border-t-2 border-gray-200">
                  <h3 className="text-lg font-bold text-red-600 mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    Danger Zone
                  </h3>
                  
                  <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
                    <p className="text-sm text-red-700 font-semibold mb-3">
                      These actions will affect the user's access to the system
                    </p>
                    
                    <div className="flex gap-3">
                      {/* Suspend/Activate Button */}
                      <button
                        type="button"
                        onClick={() => {
                          const currentUser = users.find(u => u.id === editingId);
                          if (currentUser) {
                            handleSuspendUser(editingId, currentUser.status);
                          }
                        }}
                        className={`flex-1 px-4 py-3 rounded-lg font-bold text-sm transition-all shadow-md hover:shadow-lg ${
                          users.find(u => u.id === editingId)?.status === 'suspended'
                            ? 'bg-green-500 hover:bg-green-600 text-white'
                            : 'bg-yellow-500 hover:bg-yellow-600 text-white'
                        }`}
                      >
                        {users.find(u => u.id === editingId)?.status === 'suspended' 
                          ? '✓ Activate Account' 
                          : '⏸ Suspend Account'}
                      </button>
                      
                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(editingId)}
                        className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-sm transition-all shadow-md hover:shadow-lg"
                      >
                        🗑 Delete Account
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Footer */}
              <div className="flex gap-2 lg:gap-3 pt-4 lg:pt-6 border-t-2 border-gray-200">
                <button
                  onClick={() => setShowModal(false)}
                  disabled={loading}
                  className="flex-1 px-3 lg:px-4 py-2 lg:py-3 bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold rounded-lg transition-all text-sm lg:text-base disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateOrUpdateAccount}
                  disabled={loading}
                  className="flex-1 px-3 lg:px-4 py-2 lg:py-3 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white font-bold rounded-lg shadow-lg hover:shadow-xl transition-all text-sm lg:text-base disabled:opacity-50"
                >
                  {loading ? 'Saving...' : editingId ? 'Update Account' : 'Create Account'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountPage;
