import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  roles: [],
  isLoading: false,
  error: null,
};

const rolesSlice = createSlice({
  name: 'roles',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
  },
});

export default rolesSlice.reducer;


