import { createContext, useContext, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { loginUser, logoutUser } from '../features/auth/store/thunks/authThunks.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, isLoading } = useAppSelector((state) => state.auth);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // Removed fetchUserInfo call - don't call /auth/me API
    setIsInitialized(true);
  }, []);

  const login = async (username, password) => {
    try {
      console.log('🔐 Login attempt started');
      const result = await dispatch(loginUser({ username, password })).unwrap();
      console.log('✅ Login successful');
      return { success: true, data: result };
    } catch (error) {
      console.error('❌ Login error:', error);
      // Extract error message properly
      const errorMessage = error?.message || error?.toString() || 'Login failed';
      return { success: false, error: errorMessage };
    }
  };

  const logout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const value = {
    user,
    isAuthenticated,
    isLoading: isLoading || !isInitialized,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

