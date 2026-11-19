import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { authAPI } from '../services/api';
import { recordEntranceTime } from '../services/attendanceService';
import { recordAttendanceOnLogin } from '../services/autoAttendance';
import { ElopiaLogo } from '../components/ElopiaLogo';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, setTokens, setLoading, setError, isLoading, error } = useAuthStore();

  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });

  // Clear browser autofill on mount
  React.useEffect(() => {
    // Aggressive clear of any autofilled values
    const inputs = document.querySelectorAll('input[type="text"], input[type="password"], input[type="email"]');
    inputs.forEach((input: any) => {
      input.value = '';
      input.setAttribute('autocomplete', 'off');
    });
    
    // Also clear state if it has values from cache
    setFormData({ username: '', password: '' });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      console.log('[LOGIN] Attempting login with:', { username: formData.username, password: formData.password });
      console.log('[LOGIN] API URL:', import.meta.env.VITE_API_URL || 'http://localhost:3001');
      
      const response = await authAPI.login(formData.username, formData.password);
      console.log('[LOGIN] Success:', response.data);
      console.log('🔥🔥🔥 [LOGIN] RAW USER DATA FROM BACKEND:', JSON.stringify(response.data.data.user));
      
      const { user, accessToken, refreshToken } = response.data.data;
      
      console.log('🔥🔥🔥 [LOGIN] user.assigned_kitchen:', user.assigned_kitchen);
      console.log('🔥🔥🔥 [LOGIN] user.assignedKitchen:', user.assignedKitchen);
      console.log('🔥🔥🔥 [LOGIN] user.role:', user.role);

      setUser(user);
      setTokens({ accessToken, refreshToken, expiresIn: 900 });

      // 🎯 AUTOMATIC ENTRANCE TIME RECORDING ON LOGIN
      // ✅ ONLY RECORD FOR: waiter, cashier, kitchen1, kitchen2, finance
      // ❌ DO NOT RECORD FOR: admin
      const allowedRoles = ['waiter', 'cashier', 'kitchen', 'finance'];
      if (allowedRoles.includes(user.role)) {
        const userName = user.firstName 
          ? `${user.firstName} ${user.lastName || ''}`.trim()
          : user.username;
        console.log(`[ATTENDANCE] 🎯 Recording entrance for ${user.role}: ${userName}`);
        // Call async attendance recording (don't await to avoid blocking login)
        recordAttendanceOnLogin(user.id, userName).catch(err => 
          console.error('[ATTENDANCE] Failed to record:', err)
        );
      } else {
        console.log(`[ATTENDANCE] ⏭️ Skipping entrance record for ${user.role} (admin not tracked)`);
      }

      // Redirect based on role and assigned kitchen
      if (user.role === 'kitchen') {
        const kitchenPath = user.assignedKitchen === 'kitchen2' ? '/kitchen2' : '/kitchen';
        console.log('[LOGIN] Kitchen user, redirecting to:', kitchenPath, 'assignedKitchen:', user.assignedKitchen);
        navigate(kitchenPath);
      } else if (user.role === 'waiter') {
        navigate('/waiter');
      } else if (user.role === 'cashier') {
        console.log('[LOGIN] Cashier user, redirecting to /cashier');
        navigate('/cashier');
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      console.error('[LOGIN] Failed:', err);
      console.error('[LOGIN] Error response:', err.response?.data);
      console.error('[LOGIN] Error status:', err.response?.status);
      console.error('[LOGIN] Request URL:', err.config?.url);
      
      const errorMessage = err.response?.data?.error || err.message || 'Login failed';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 to-primary-900 flex items-center justify-center p-4">
      <div className="card w-full max-w-md shadow-xl">
        <div className="text-center mb-8">
          {/* 🏆 ELOPIA COFFEE LOGO - CRITICAL BRANDING */}
          <div className="mb-6 flex flex-col items-center">
            <div className="w-full max-w-sm h-48 flex items-center justify-center bg-white rounded-2xl p-8 shadow-lg">
              <ElopiaLogo size="xl" className="!w-full !h-full" />
            </div>
            <h2 className="mt-6 text-2xl font-bold text-white">ELOPIA Coffee</h2>
            <p className="text-sm text-white/80">Restaurant Management System</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">Username</label>
            <input
              type="text"
              name="username"
              className="form-input"
              value={formData.username}
              onChange={handleChange}
              required
              disabled={isLoading}
              placeholder="admin"
              autoComplete="off"
            />
          </div>

          <div>
            <label className="form-label">Password</label>
            <input
              type="password"
              name="password"
              className="form-input"
              value={formData.password}
              onChange={handleChange}
              required
              disabled={isLoading}
              placeholder="admin"
              autoComplete="off"
            />
          </div>

          <button
            type="submit"
            className="btn-primary btn-block btn-lg"
            disabled={isLoading}
          >
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
