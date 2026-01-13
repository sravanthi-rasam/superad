export * from './cacheMiddleware.js';
export * from './csrfMiddleware.js';
export * from './errorMiddleware.js';
export * from './loggerMiddleware.js';
export * from './refreshMiddleware.js';
export * from './authMiddleware.jsx';

export const combineMiddlewares = (...middlewares) => {
  return (next, options = {}) => {
    return middlewares.reduceRight(
      (acc, middleware) => {
        return middleware(acc, options);
      },
      next
    );
  };
};

export const createDefaultMiddlewareStack = () => {
  const { 
    csrfMiddleware,
    refreshMiddleware,
    errorMiddleware,
    loggerMiddleware 
  } = await import('./index.js');
  
  return combineMiddlewares(
    loggerMiddleware,
    errorMiddleware,
    refreshMiddleware,
    csrfMiddleware
  );
};

