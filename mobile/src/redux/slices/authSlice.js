import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    user: null,
    token: null,
    darkMode: false,
    sidebarOpen: false,
    hasShownSplash: false,
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setHasShownSplash: (state, action) => {
            state.hasShownSplash = action.payload;
        },
        setCredentials: (state, action) => {
            const { user, token } = action.payload;
            state.user = user;
            state.token = token;
        },
        logout: (state) => {
            state.user = null;
            state.token = null;
            state.sidebarOpen = false;
        },
        setTheme: (state, action) => {
            state.darkMode = action.payload;
        },
        toggleSidebar: (state) => {
            state.sidebarOpen = !state.sidebarOpen;
        },
        setSidebarOpen: (state, action) => {
            state.sidebarOpen = action.payload;
        }
    },
});

export const { setCredentials, logout, setTheme, toggleSidebar, setSidebarOpen, setHasShownSplash } = authSlice.actions;

export default authSlice.reducer;
