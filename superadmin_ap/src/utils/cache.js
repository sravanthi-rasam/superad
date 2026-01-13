const CACHE_PREFIX = "superadmin_";

export const getCache = (key) => {
  try {
    const item = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!item) return null;
    
    const parsed = JSON.parse(item);
    
    if (parsed.expires && parsed.expires < Date.now()) {
      removeCache(key);
      return null;
    }
    
    return parsed.value;
  } catch (error) {
    console.error(`Error getting cache for key ${key}:`, error);
    return null;
  }
};

export const setCache = (key, value, ttl) => {
  try {
    const item = { value };
    
    if (ttl) {
      item.expires = Date.now() + ttl;
    }
    
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(item));
  } catch (error) {
    console.error(`Error setting cache for key ${key}:`, error);
  }
};

export const removeCache = (key) => {
  try {
    localStorage.removeItem(`${CACHE_PREFIX}${key}`);
  } catch (error) {
    console.error(`Error removing cache for key ${key}:`, error);
  }
};

export const clearCache = () => {
  try {
    const keys = Object.keys(localStorage);
    keys.forEach((key) => {
      if (key.startsWith(CACHE_PREFIX)) {
        localStorage.removeItem(key);
      }
    });
  } catch (error) {
    console.error("Error clearing cache:", error);
  }
};

export const hasCache = (key) => {
  return getCache(key) !== null;
};

export const CacheKeys = {
  USER_PERMISSIONS: "user_permissions",
  USER_ROLES: "user_roles",
  DASHBOARD_STATS: "dashboard_stats",
  JOBS_LIST: "jobs_list",
  CANDIDATES_LIST: "candidates_list",
  ADMINS_LIST: "admins_list",
};


