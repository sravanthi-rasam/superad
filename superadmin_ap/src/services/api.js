// Use axiosInstance instead of fetch to ensure all requests go through interceptors
// This ensures 429 errors and token refresh are handled globally for ALL APIs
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

// All API functions now use apiRequest which goes through axiosInstance
// This ensures ALL requests are handled by the axios interceptor globally
export const authAPI = {
  login: (username, password) => {
    return axiosInstance.post('/auth/login', { username, password });
  },
  
  logout: async () => {
    return axiosInstance.post('/auth/logout');
  },
  
  getUserInfo: () => axiosInstance.get('/auth/me'),
  
  refreshToken: async (refreshToken) => {
    return axiosInstance.post('/auth/refresh', { refreshToken });
  },
};

export const usersAPI = {
  getAllUsers: () => apiRequest("/organizations/superadmin/users", { method: "GET" }),
  
  createUser: (payload) => apiRequest("/users/superadmin", {
    method: "POST",
    body: JSON.stringify(payload),
  }),
  
  toggleUserStatus: (userId, organizationId, isActive) => 
    apiRequest(`/auth/superadmin/users/${userId}/toggle-status?organizationId=${organizationId}`, {
      method: "POST",
      body: JSON.stringify({ isActive }),
    }),
};

export const rolesAPI = {
  getRolesOverview: () => apiRequest("/roles/superadmin/overview", { method: "GET" }),
  
  getPermissionCatalog: () => apiRequest("/roles/permissions/catalog", { method: "GET" }),
  
  createRole: (payload) => apiRequest(`/roles/${payload.organizationId || 'superadmin'}`, {
    method: "POST",
    body: JSON.stringify(payload),
  }),
  
  getRoleOptions: () => apiRequest("/roles?organizationId=superadmin", { method: "GET" }),
};

export const jobsAPI = {
  getAllJobs: () => apiRequest("/jobs", { method: "GET" }),
  
  getJobById: (id) => apiRequest(`/jobs/${id}`, { method: "GET" }),
  
  createJob: (payload) => apiRequest("/jobs", {
    method: "POST",
    body: JSON.stringify(payload),
  }),
  
  updateJob: (id, payload) => apiRequest(`/jobs/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  }),
  
  deleteJob: (id) => apiRequest(`/jobs/${id}`, { method: "DELETE" }),
  
  getJobCandidates: (id) => apiRequest(`/jobs/${id}/candidates`, { method: "GET" }),
};

export const candidatesAPI = {
  getAllCandidates: (includeDeleted = false) => 
    apiRequest(`/auth/superadmin/all-candidates?includeDeleted=${includeDeleted}`, { method: "GET" }),
  
  softDeleteCandidate: (candidateId) => 
    apiRequest(`/auth/superadmin/candidates/${candidateId}/soft-delete`, { method: "POST" }),
  
  restoreCandidate: (candidateId) => 
    apiRequest(`/auth/superadmin/candidates/${candidateId}/restore`, { method: "POST" }),
};

export const adminsAPI = {
  getAdminOrganizations: () => apiRequest("/auth/admins", { method: "GET" }),
  
  getAdminCreditsList: () => apiRequest("/auth/admins-credits", { method: "GET" }),
  
  getAdminPaymentsList: () => apiRequest("/auth/admins-payments", { method: "GET" }),
  
  getAdminCreditsByOrg: (organizationId) => 
    apiRequest(`/auth/admins/${organizationId}/credits`, { method: "GET" }),
  
  getAdminPaymentByOrg: (organizationId) => 
    apiRequest(`/auth/admins/${organizationId}/payment`, { method: "GET" }),
  
  updateAdminCredits: (organizationId, payload) => 
    apiRequest(`/auth/admins/${organizationId}/credits`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  
  createAdmin: (payload) => apiRequest("/auth/create-admin", {
    method: "POST",
    body: JSON.stringify(payload),
  }),
};

export const dashboardAPI = {
  getDashboardStats: () => apiRequest("/auth/superadmin/dashboard-stats", { method: "GET" }),
};

export const verificationsAPI = {
  getVerifications: () => apiRequest("/auth/superadmin/verifications", { method: "GET" }),
  
  getVerificationById: (id) => apiRequest(`/auth/superadmin/verifications/${id}`, { method: "GET" }),
  
  updateVerification: (id, payload) => 
    apiRequest(`/auth/superadmin/verifications/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};
