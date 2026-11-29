import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    user: null,
    isAuthenticated: false,
    authChecked: false,
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setAuthUser(state, action) {
            state.user = action.payload || null;
            state.isAuthenticated = Boolean(action.payload);
            state.authChecked = true;
        },
        clearAuth(state) {
            state.user = null;
            state.isAuthenticated = false;
            state.authChecked = true;
        },
        setAuthChecked(state, action) {
            state.authChecked = Boolean(action.payload);
        },
    },
});

export const { setAuthUser, clearAuth, setAuthChecked } = authSlice.actions;

export const selectCurrentUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectAuthChecked = (state) => state.auth.authChecked;

export default authSlice.reducer;
