import { createAsyncThunk } from '@reduxjs/toolkit';
import { authAPI } from '../api/authAPI.js';
import { setAccessToken, removeAccessToken } from '../../../../utils/csrf.js';

export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ username, password }, { rejectWithValue, signal }) => {
    try {
      // Check if request was aborted
      if (signal?.aborted) {
        return rejectWithValue('Login request was cancelled');
      }

      console.log('📡 Calling /auth/login API (ONCE)...');
      const response = await authAPI.login(username, password);
      
      if (response.data?.accessToken) {
        setAccessToken(response.data.accessToken);
      }
      
      console.log('✅ Login API response received');
      return response.data;
    } catch (error) {
      // Handle 429 errors specifically
      if (error.response?.status === 429) {
        console.error('❌ 429 Too Many Requests on login - DO NOT retry');
        return rejectWithValue('Too many login attempts. Please wait a moment before trying again.');
      }
      
      const errorMessage = error.response?.data?.message || error.message || 'Login failed';
      console.error('❌ Login failed:', errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await authAPI.logout();
      removeAccessToken();
      return null;
    } catch (error) {
      removeAccessToken();
      return rejectWithValue(error.response?.data?.message || error.message || 'Logout failed');
    }
  }
);

export const fetchUserInfo = createAsyncThunk(
  'auth/fetchUserInfo',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authAPI.getUserInfo();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message || 'Failed to fetch user info');
    }
  }
);


