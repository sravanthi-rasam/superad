import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    items: [],
    loading: false,
    error: null,
};

const verificationsSlice = createSlice({
    name: 'verifications',
    initialState,
    reducers: {
        setVerifications: (state, action) => {
            state.items = action.payload;
        },
        setLoading: (state, action) => {
            state.loading = action.payload;
        },
        setError: (state, action) => {
            state.error = action.payload;
        },
    },
});

export const { setVerifications, setLoading, setError } = verificationsSlice.actions;
export default verificationsSlice.reducer;
