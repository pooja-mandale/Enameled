import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    user: null,
    token: null,
    darkMode: false,
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setCredentials: (state, action) => {
            const { user, token } = action.payload;
            state.user = user;
            state.token = token;
        },
        logout: (state) => {
            state.user = null;
            state.token = null;
        },
        setTheme: (state, action) => {
            state.darkMode = action.payload;
        }
    },
});

export const { setCredentials, logout, setTheme } = authSlice.actions;

export default authSlice.reducer;
