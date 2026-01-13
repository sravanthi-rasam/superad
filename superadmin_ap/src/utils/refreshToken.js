import { getRefreshToken, getXSRFToken, setAccessToken } from "./csrf.js";
import { removeCache, CacheKeys } from "./cache.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8001";
const SUPERADMIN_TENANT = import.meta.env.VITE_SUPERADMIN_TENANT || "superadmin";

// Token expiration buffer - refresh this many seconds before token expires
// Defaults to 10% of token lifetime or minimum 5 seconds
const TOKEN_REFRESH_BUFFER_SECONDS = parseInt(
  import.meta.env.VITE_TOKEN_REFRESH_BUFFER_SECONDS || '0', 
  10
);

/**
 * Refreshes the access token using the refresh token
 * @returns {Promise<{success: boolean, accessToken?: string, error?: string}>}
 */
export const refreshAccessToken = async () => {
  try {
    console.log("🔄 refreshAccessToken() called - Starting token refresh...");
    
    // Debug: Log all available cookies
    const allCookies = document.cookie.split(";").map(c => c.trim());
    console.log("🍪 All available cookies:", allCookies);
    console.log("🍪 Cookie names:", allCookies.map(c => c.split("=")[0]));
    
    const refreshToken = getRefreshToken();
    const xsrfToken = getXSRFToken();

    console.log("🔍 Token check:", {
      hasRefreshToken: !!refreshToken,
      refreshTokenLength: refreshToken?.length || 0,
      refreshTokenPreview: refreshToken ? `${refreshToken.substring(0, 20)}...` : 'missing',
      hasXSRFToken: !!xsrfToken,
      xsrfTokenLength: xsrfToken?.length || 0,
    });

    // If refresh token is not readable (likely HttpOnly cookie), 
    // we can still make the request - the cookie will be sent automatically with credentials: "include"
    if (!refreshToken) {
      console.warn("⚠️ Cannot read refresh_token from cookies (likely HttpOnly)");
      console.warn("⚠️ Will send request with credentials: 'include' - backend will read cookie automatically");
      
      // Check if XSRF token is available (this one should be readable)
      if (!xsrfToken) {
        console.error("❌ No XSRF token available");
        return { success: false, error: "No XSRF token available" };
      }
      
      // Make request without refresh token in body - backend will read it from cookie
      // Some backends read refresh token from cookie, others from body
      // We'll send an empty refreshToken in body as fallback, but cookie will be sent automatically
      return await makeRefreshRequest(null, xsrfToken);
    }

    if (!xsrfToken) {
      console.error("❌ No XSRF token available");
      return { success: false, error: "No XSRF token available" };
    }
    
    return await makeRefreshRequest(refreshToken, xsrfToken);
  } catch (error) {
    console.error("Token refresh error:", error);
    return { success: false, error: error.message || "Token refresh failed" };
  }
};

// Extract the actual refresh request logic
const makeRefreshRequest = async (refreshToken, xsrfToken) => {
  try {
    console.log(`📡 Calling POST ${API_BASE_URL}/auth/refresh with X-CSRF-Token header...`);
    console.log(`📤 Request Headers:`, {
      "Content-Type": "application/json",
      "X-CSRF-Token": xsrfToken ? `${xsrfToken.substring(0, 10)}...` : 'missing',
      "X-Tenant-ID": SUPERADMIN_TENANT,
    });
    
    // If refreshToken is null (HttpOnly cookie), backend will read it from cookie automatically
    // We still send it in body if available, but credentials: "include" ensures cookie is sent
    const requestBody = refreshToken 
      ? JSON.stringify({ refreshToken })
      : JSON.stringify({}); // Empty body - backend reads from cookie
    
    console.log(`📤 Request Body:`, refreshToken 
      ? { refreshToken: `${refreshToken.substring(0, 20)}...` }
      : { note: "Refresh token will be read from HttpOnly cookie automatically" }
    );
    console.log(`📤 Credentials: "include" - All cookies (including refresh_token) will be sent automatically`);
    
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": xsrfToken,
        "X-Tenant-ID": SUPERADMIN_TENANT,
      },
      credentials: "include", // This sends ALL cookies including HttpOnly refresh_token
      body: requestBody,
    });

    console.log(`📥 Refresh API Response Status: ${response.status} ${response.statusText}`);
    console.log(`📥 Response Headers:`, Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("❌ Refresh API Error Response:", {
        status: response.status,
        statusText: response.statusText,
        errorData: errorData,
      });
      const errorMessage = errorData?.error || errorData?.message || `Token refresh failed with status ${response.status}`;
      console.error("❌ Token refresh failed:", errorMessage);
      return { success: false, error: errorMessage };
    }

    const data = await response.json();
    
    console.log("✅ Refresh API Success Response:");
    console.log("📥 Full Response Data:", JSON.stringify(data, null, 2));
    console.log("📥 Response Summary:", {
      hasMessage: !!data.message,
      message: data.message,
      hasAccessToken: !!data.accessToken,
      accessTokenLength: data.accessToken?.length || 0,
      accessTokenPreview: data.accessToken ? `${data.accessToken.substring(0, 50)}...` : 'missing',
    });
    
    if (data.accessToken) {
      // Set the new access token in localStorage
      setAccessToken(data.accessToken);
      // Clear user cache to force refresh of user data
      clearUserCache();
      console.log("✅ Access token refreshed successfully");
      console.log(`✅ Message from backend: "${data.message || 'Token refreshed successfully'}"`);
      return { success: true, accessToken: data.accessToken };
    }

    console.error("❌ Token refresh response missing accessToken");
    console.error("❌ Response data:", data);
    return { success: false, error: "Token refresh response missing accessToken" };
  } catch (error) {
    console.error("Token refresh error:", error);
    return { success: false, error: error.message || "Token refresh failed" };
  }
};

/**
 * Get the token expiration buffer time in milliseconds
 * Uses environment variable or calculates dynamically from token lifetime
 */
const getTokenRefreshBuffer = (tokenLifetimeSeconds) => {
  if (TOKEN_REFRESH_BUFFER_SECONDS > 0) {
    // Use configured buffer from env var
    return TOKEN_REFRESH_BUFFER_SECONDS * 1000;
  }
  // Default: 10% of token lifetime or minimum 5 seconds
  const bufferSeconds = Math.max(5, Math.floor(tokenLifetimeSeconds * 0.1));
  return bufferSeconds * 1000;
};

export const isTokenExpired = (token) => {
  if (!token) return true;

  try {
    const [, payload] = token.split(".");
    const decoded = JSON.parse(atob(payload));
    const exp = decoded.exp;
    const iat = decoded.iat;

    if (!exp) return true;

    // Calculate token lifetime
    const tokenLifetimeSeconds = exp - (iat || exp);
    const bufferMs = getTokenRefreshBuffer(tokenLifetimeSeconds);

    const expirationTime = exp * 1000;
    const now = Date.now();

    return expirationTime < now + bufferMs;
  } catch (error) {
    console.error("Error checking token expiration:", error);
    return true;
  }
};

const clearUserCache = () => {
  try {
    const userCacheKeys = [
      CacheKeys.USER_PERMISSIONS,
      CacheKeys.USER_ROLES,
    ];

    userCacheKeys.forEach((key) => {
      removeCache(key);
    });
  } catch (error) {
    console.error("Error clearing user cache:", error);
  }
};

/**
 * Refreshes the access token with retry logic
 * @param {number} maxRetries - Maximum number of retry attempts
 * @param {number} retryDelay - Delay between retries in milliseconds
 * @returns {Promise<{success: boolean, accessToken?: string, error?: string}>}
 */
export const refreshTokenWithRetry = async (maxRetries = 3, retryDelay = 1000) => {
  for (let i = 0; i < maxRetries; i++) {
    const result = await refreshAccessToken();
    if (result.success) {
      return result;
    }

    if (i < maxRetries - 1) {
      await new Promise((resolve) => setTimeout(resolve, retryDelay));
    }
  }

  return { success: false, error: "Token refresh failed after retries" };
};

/**
 * Sets up automatic token refresh before expiration
 * @param {string} token - The access token to monitor
 * @param {Function} onRefreshSuccess - Callback when refresh succeeds
 * @param {Function} onRefreshFailure - Callback when refresh fails
 * @returns {Function} Cleanup function to cancel the auto-refresh
 */
export const setupAutoTokenRefresh = (token, onRefreshSuccess, onRefreshFailure) => {
  if (!token) {
    return () => {};
  }

  try {
    const [, payload] = token.split(".");
    const decoded = JSON.parse(atob(payload));
    const exp = decoded.exp;
    const iat = decoded.iat;

    if (!exp) {
      return () => {};
    }

    // Calculate token lifetime and buffer dynamically
    const tokenLifetimeSeconds = exp - (iat || exp);
    const bufferMs = getTokenRefreshBuffer(tokenLifetimeSeconds);

    const expirationTime = exp * 1000;
    const now = Date.now();
    const timeUntilExpiration = expirationTime - now;
    const refreshTime = timeUntilExpiration - bufferMs; // Refresh before expiration based on dynamic buffer

    if (refreshTime <= 0) {
      // Token expires soon, refresh immediately
      refreshAccessToken().then((result) => {
        if (result.success) {
          onRefreshSuccess?.(result.accessToken);
        } else {
          onRefreshFailure?.(result.error);
        }
      });
      return () => {};
    }

    const timeoutId = setTimeout(() => {
      refreshAccessToken().then((result) => {
        if (result.success) {
          onRefreshSuccess?.(result.accessToken);
        } else {
          onRefreshFailure?.(result.error);
        }
      });
    }, refreshTime);

    return () => clearTimeout(timeoutId);
  } catch (error) {
    console.error("Error setting up auto token refresh:", error);
    return () => {};
  }
};


