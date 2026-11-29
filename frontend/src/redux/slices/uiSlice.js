import { createSlice } from '@reduxjs/toolkit';

let nextToastId = 1;

const uiSlice = createSlice({
    name: 'ui',
    initialState: {
        toasts: [],
    },
    reducers: {
        addToast(state, action) {
            const { type = 'info', title = '', message } = action.payload || {};
            if (!message) return;
            state.toasts.push({
                id: nextToastId++,
                type,
                title,
                message,
            });
        },
        removeToast(state, action) {
            state.toasts = state.toasts.filter((toast) => toast.id !== action.payload);
        },
    },
});

export const { addToast, removeToast } = uiSlice.actions;

export const selectToasts = (state) => state.ui.toasts;

export default uiSlice.reducer;
