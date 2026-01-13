import { getXSRFToken, getCSRFToken, isValidXSRFToken } from '../csrf.js';

export const csrfMiddleware = (next, options = {}) => {
  return async (endpoint, requestOptions = {}) => {
    const headers = requestOptions.headers || {};
    
    const csrfToken = getCSRFToken();
    
    if (csrfToken && isValidXSRFToken(csrfToken)) {
      if (!headers['X-CSRF-Token'] && !headers['x-csrf-token']) {
        headers['X-CSRF-Token'] = csrfToken;
      }
    }

    const updatedOptions = {
      ...requestOptions,
      headers: {
        ...headers,
        ...requestOptions.headers,
      },
    };

    return next(endpoint, updatedOptions);
  };
};

export const validateCSRFMiddleware = (next, options = {}) => {
  return async (endpoint, requestOptions = {}) => {
    if (requestOptions.method === 'GET' || !requestOptions.method) {
      return next(endpoint, requestOptions);
    }

    const csrfToken = getCSRFToken();
    
    if (!csrfToken || !isValidXSRFToken(csrfToken)) {
      throw new Error('Invalid or missing CSRF token');
    }

    return next(endpoint, requestOptions);
  };
};

