import axiosInstance from '../../../../config/axios.js';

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


