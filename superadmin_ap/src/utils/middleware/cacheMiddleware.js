import { getCache, setCache, CacheKeys } from '../cache.js';

export const cacheMiddleware = (next, options = {}, cacheKey = null, ttl = 5 * 60 * 1000) => {
  return async (endpoint, requestOptions = {}) => {
    if (cacheKey && requestOptions.method === 'GET' || !requestOptions.method) {
      const cached = getCache(cacheKey);
      if (cached !== null) {
        return cached;
      }
    }

    const response = await next(endpoint, requestOptions);

    if (cacheKey && response) {
      setCache(cacheKey, response, ttl);
    }

    return response;
  };
};

export const createCacheMiddleware = (cacheKey, ttl = 5 * 60 * 1000) => {
  return (next, options) => cacheMiddleware(next, options, cacheKey, ttl);
};

export const clearCacheMiddleware = (cacheKey) => {
  return async (next, options = {}) => {
    return async (endpoint, requestOptions = {}) => {
      if (cacheKey) {
        const { removeCache } = await import('../cache.js');
        removeCache(cacheKey);
      }
      return next(endpoint, requestOptions);
    };
  };
};

