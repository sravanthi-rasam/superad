import { getAccessToken } from '../csrf.js';
import { refreshAccessToken } from '../refreshToken.js';

export const refreshMiddleware = (next, options = {}) => {
  return async (endpoint, requestOptions = {}) => {
    let response;
    
    try {
      response = await next(endpoint, requestOptions);
      return response;
    } catch (error) {
      if (error?.status === 401 || error?.response?.status === 401) {
        const accessToken = getAccessToken();
        
        if (accessToken) {
          const refreshed = await refreshAccessToken();
          
          if (refreshed) {
            try {
              response = await next(endpoint, requestOptions);
              return response;
            } catch (retryError) {
              throw new Error('Session expired. Please login again.');
            }
          } else {
            throw new Error('Session expired. Please login again.');
          }
        } else {
          throw new Error('Session expired. Please login again.');
        }
      }
      
      throw error;
    }
  };
};

export const autoRefreshMiddleware = (next, options = {}) => {
  return async (endpoint, requestOptions = {}) => {
    const { setupAutoTokenRefresh } = await import('../refreshToken.js');
    const { getAccessToken } = await import('../csrf.js');
    
    const token = getAccessToken();
    
    if (token) {
      setupAutoTokenRefresh(
        token,
        () => {
          if (import.meta.env.DEV) {
            console.log('🔄 Token refreshed automatically');
          }
        },
        () => {
          if (import.meta.env.DEV) {
            console.warn('⚠️ Token refresh failed');
          }
        }
      );
    }
    
    return next(endpoint, requestOptions);
  };
};

