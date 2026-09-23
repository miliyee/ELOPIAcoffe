import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useLogoStore } from '../store/logoStore';
import { authAPI } from '../services/api';
import { recordAttendanceOnLogin } from '../services/autoAttendance';
import elopiaLogoSvg from '../assets/elopia-logo.svg';
import elopiaLogoPng from '../assets/elopia-logo.png';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, setTokens, setLoading, setError, isLoading, error } = useAuthStore();
  const { logoImage, loadLogo } = useLogoStore();
  const [logoLoaded, setLogoLoaded] = useState(false);

  // Load logo on mount
  React.useEffect(() => {
    loadLogo().then(() => setLogoLoaded(true));
  }, [loadLogo]);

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
      const response = await authAPI.login(formData.username, formData.password);
      console.log('[LOGIN] Success:', response.data);
      const { user, accessToken, refreshToken } = response.data.data;

      setUser(user);
      setTokens({ accessToken, refreshToken, expiresIn: 900 });

      // 🎯 AUTOMATIC ATTENDANCE RECORDING ON LOGIN
      recordAttendanceOnLogin(user.id, user.username);

      navigate('/dashboard');
    } catch (err: any) {
      console.error('[LOGIN] Failed:', err.response?.data || err.message);
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 to-primary-900 flex items-center justify-center p-4">
      <div className="card w-full max-w-md shadow-xl">
        <div className="text-center mb-8">
          {/* ELOPIA COFFEE LOGO - Critical System Branding */}
          <div className="mb-8 flex flex-col items-center">
            {logoImage ? (
              // Custom uploaded logo (admin can override)
              <img 
                src={logoImage} 
                className="w-full max-w-md h-64 object-contain"
                alt="System Logo"
              />
            ) : (
              // Default ELOPIA Coffee Logo
              <div className="w-full max-w-md h-64 flex items-center justify-center bg-white rounded-lg p-6 shadow-inner">
                <img 
                  src={elopiaLogoPng} 
                  className="w-full h-full object-contain"
                  alt="ELOPIA Coffee Logo"
                  onError={(e) => {
                    // Fallback to SVG if PNG fails
                    e.currentTarget.src = elopiaLogoSvg;
                  }}
                />
              </div>
            )}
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
