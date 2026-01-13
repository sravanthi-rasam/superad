import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/store/slice/authSlice.js';
import usersReducer from '../features/users/store/slice/usersSlice.js';
import rolesReducer from '../features/roles/store/slice/rolesSlice.js';
import dashboardReducer from '../features/dashboard/store/slice/dashboardSlice.js';
import verificationsReducer from '../features/verifications/store/slice/verificationsSlice.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    users: usersReducer,
    roles: rolesReducer,
    dashboard: dashboardReducer,
    verifications: verificationsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST'],
      },
    }),
});

export default store;

