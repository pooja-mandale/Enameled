import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    persistStore,
    persistReducer,
    FLUSH,
    REHYDRATE,
    PAUSE,
    PERSIST,
    PURGE,
    REGISTER,
} from 'redux-persist';

import { authApi } from './apis/authApi';
import { contentApi } from './apis/contentApi';
import { testApi } from './apis/testApi';
import { userApi } from './apis/userApi';
import { memeApi } from './apis/memeApi';
import { paymentApi } from './apis/paymentApi';
import { plannerApi } from './apis/plannerApi';
import { questionApi } from './apis/questionApi';
import authReducer from './slices/authSlice';

// ─── Persist config: only the auth slice is persisted ────────────────────────
// RTK Query cache slices are intentionally NOT persisted (they refetch on mount)
const persistConfig = {
    key: 'enamal-auth',
    storage: AsyncStorage,
    whitelist: ['auth'],   // only persist the auth slice
};

const rootReducer = combineReducers({
    auth: authReducer,
    [authApi.reducerPath]: authApi.reducer,
    [contentApi.reducerPath]: contentApi.reducer,
    [testApi.reducerPath]: testApi.reducer,
    [userApi.reducerPath]: userApi.reducer,
    [memeApi.reducerPath]: memeApi.reducer,
    [paymentApi.reducerPath]: paymentApi.reducer,
    [plannerApi.reducerPath]: plannerApi.reducer,
    [questionApi.reducerPath]: questionApi.reducer,
});

// Wrapper to prevent persisting "hasShownSplash" state from auth slice
const rootReducerWithClearSplash = (state, action) => {
    // We clear out hasShownSplash when rehydrating from storage
    if (action.type === REHYDRATE && action.payload && action.payload.auth) {
        action.payload.auth.hasShownSplash = false;
        action.payload.auth.sidebarOpen = false;
    }
    return rootReducer(state, action);
};

const persistedReducer = persistReducer(persistConfig, rootReducerWithClearSplash);

export const store = configureStore({
    reducer: persistedReducer,
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            // Required to avoid redux-persist action serialization warnings
            serializableCheck: {
                ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
            },
        }).concat(
            authApi.middleware,
            contentApi.middleware,
            testApi.middleware,
            userApi.middleware,
            memeApi.middleware,
            paymentApi.middleware,
            plannerApi.middleware,
            questionApi.middleware,
        ),
});

export const persistor = persistStore(store);

setupListeners(store.dispatch);
