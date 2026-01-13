export const errorMiddleware = (next, options = {}) => {
  return async (endpoint, requestOptions = {}) => {
    try {
      const response = await next(endpoint, requestOptions);
      return response;
    } catch (error) {
      const formattedError = formatError(error);
      throw formattedError;
    }
  };
};

export const formatError = (error) => {
  if (error?.response) {
    const { data, status } = error.response;
    const message = data?.error || data?.message || `Request failed with status ${status}`;
    
    const formattedError = new Error(message);
    formattedError.response = error.response;
    formattedError.status = status;
    formattedError.originalError = error;
    
    return formattedError;
  }

  if (error?.message) {
    return error;
  }

  return new Error('Network error. Please check your connection.');
};

export const handleError = (error, handlers = {}) => {
  const status = error?.status || error?.response?.status;
  
  if (status && handlers[status]) {
    return handlers[status](error);
  }
  
  if (handlers.default) {
    return handlers.default(error);
  }
  
  throw error;
};

export const retryOnErrorMiddleware = (maxRetries = 3, retryDelay = 1000) => {
  return (next, options = {}) => {
    return async (endpoint, requestOptions = {}) => {
      let lastError = null;
      
      for (let i = 0; i < maxRetries; i++) {
        try {
          return await next(endpoint, requestOptions);
        } catch (error) {
          lastError = error;
          
          if (error?.status >= 400 && error?.status < 500) {
            throw error;
          }
          
          if (i < maxRetries - 1) {
            await new Promise(resolve => setTimeout(resolve, retryDelay));
          }
        }
      }
      
      throw lastError || new Error('Request failed after retries');
    };
  };
};

