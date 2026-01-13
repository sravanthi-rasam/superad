export const getXSRFToken = () => {
  try {
    const cookies = document.cookie.split(";");
    for (const cookie of cookies) {
      const [name, value] = cookie.trim().split("=");
      if (name === "XSRF-TOKEN") {
        return decodeURIComponent(value);
      }
    }
    return null;
  } catch (error) {
    console.error("Error getting XSRF token:", error);
    return null;
  }
};

export const setXSRFToken = (token) => {
  try {
    document.cookie = `XSRF-TOKEN=${encodeURIComponent(token)}; path=/; SameSite=Lax`;
  } catch (error) {
    console.error("Error setting XSRF token:", error);
  }
};

export const removeXSRFToken = () => {
  try {
    document.cookie = "XSRF-TOKEN=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  } catch (error) {
    console.error("Error removing XSRF token:", error);
  }
};

export const isValidXSRFToken = (token) => {
  if (!token) return false;
  return token.length > 0;
};

export const getCSRFToken = () => {
  return getXSRFToken();
};

export const getRefreshToken = () => {
  try {
    const cookies = document.cookie.split(";");
    const cookieMap = {};
    
    // Build a map of all cookies for debugging
    for (const cookie of cookies) {
      const [name, value] = cookie.trim().split("=");
      if (name && value) {
        cookieMap[name] = decodeURIComponent(value);
      }
    }
    
    console.log("🍪 All cookies found:", Object.keys(cookieMap));
    
    // Try multiple possible cookie names (case-insensitive)
    const possibleNames = [
      "refresh_token",      // snake_case
      "refreshToken",        // camelCase
      "RefreshToken",        // PascalCase
      "REFRESH_TOKEN",       // UPPER_SNAKE_CASE
      "refresh-token",       // kebab-case
      "Refresh-Token",       // Kebab-Case
    ];
    
    for (const name of possibleNames) {
      if (cookieMap[name]) {
        console.log(`✅ Found refresh token with name: "${name}"`);
        return cookieMap[name];
      }
    }
    
    // If not found, log all cookie names for debugging
    console.warn("⚠️ Refresh token not found. Available cookie names:", Object.keys(cookieMap));
    return null;
  } catch (error) {
    console.error("Error getting refresh token:", error);
    return null;
  }
};

export const getAccessToken = () => {
  try {
    return localStorage.getItem("accessToken");
  } catch (error) {
    console.error("Error getting access token:", error);
    return null;
  }
};

export const setAccessToken = (token) => {
  try {
    localStorage.setItem("accessToken", token);
  } catch (error) {
    console.error("Error setting access token:", error);
  }
};

export const removeAccessToken = () => {
  try {
    localStorage.removeItem("accessToken");
  } catch (error) {
    console.error("Error removing access token:", error);
  }
};


