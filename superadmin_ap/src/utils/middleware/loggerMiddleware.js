export const loggerMiddleware = (next, options = {}) => {
  return async (endpoint, requestOptions = {}) => {
    const isDev = import.meta.env.DEV;
    
    if (isDev) {
      console.group(`🌐 API Request: ${requestOptions.method || 'GET'} ${endpoint}`);
      console.log('Options:', requestOptions);
      
      const startTime = Date.now();
      
      try {
        const response = await next(endpoint, requestOptions);
        const duration = Date.now() - startTime;
        
        console.log('✅ Response:', response);
        console.log(`⏱️ Duration: ${duration}ms`);
        console.groupEnd();
        
        return response;
      } catch (error) {
        const duration = Date.now() - startTime;
        
        console.error('❌ Error:', error);
        console.log(`⏱️ Duration: ${duration}ms`);
        console.groupEnd();
        
        throw error;
      }
    }
    
    return next(endpoint, requestOptions);
  };
};

export const requestLogger = (endpoint, requestOptions) => {
  if (import.meta.env.DEV) {
    console.log(`📤 Request: ${requestOptions.method || 'GET'} ${endpoint}`, requestOptions);
  }
};

export const responseLogger = (endpoint, response, duration) => {
  if (import.meta.env.DEV) {
    console.log(`📥 Response: ${endpoint}`, response, `(${duration}ms)`);
  }
};

export const errorLogger = (endpoint, error, duration) => {
  if (import.meta.env.DEV) {
    console.error(`❌ Error: ${endpoint}`, error, `(${duration}ms)`);
  }
};

