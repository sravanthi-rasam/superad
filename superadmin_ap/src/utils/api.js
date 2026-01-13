import axiosInstance from '../config/axios.js';

export const apiRequest = async (endpoint, options = {}) => {
  try {
    const response = await axiosInstance({
      url: endpoint,
      method: options.method || 'GET',
      data: options.body ? JSON.parse(options.body) : options.data,
      params: options.params,
      ...options,
    });
    return response.data;
  } catch (error) {
    // CRITICAL: Preserve error.config for axios interceptor to work
    // The interceptor needs error.config to retry requests after token refresh
    if (error.response) {
      const errorMessage = error.response.data?.error || error.response.data?.message || `Request failed with status ${error.response.status}`;
      
      // Preserve the original axios error structure
      // This allows the interceptor to access originalRequest.config for retry
      error.message = errorMessage;
      // Keep error.config, error.response intact for interceptor
      throw error;
    }
    throw error;
  }
};


