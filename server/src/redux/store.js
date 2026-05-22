import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { authApi } from './apis/authApi';
import { contentApi } from './apis/contentApi';
import { testApi } from './apis/testApi';
import { userApi } from './apis/userApi';
import { memeApi } from './apis/memeApi';
import { paymentApi } from './apis/paymentApi';
import { plannerApi } from './apis/plannerApi';
import { questionApi } from './apis/questionApi';
import authReducer from './slices/authSlice';

export const store = configureStore({
    reducer: {
        auth: authReducer,
        [authApi.reducerPath]: authApi.reducer,
        [contentApi.reducerPath]: contentApi.reducer,
        [testApi.reducerPath]: testApi.reducer,
        [userApi.reducerPath]: userApi.reducer,
        [memeApi.reducerPath]: memeApi.reducer,
        [paymentApi.reducerPath]: paymentApi.reducer,
        [plannerApi.reducerPath]: plannerApi.reducer,
        [questionApi.reducerPath]: questionApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().concat(
            authApi.middleware,
            contentApi.middleware,
            testApi.middleware,
            userApi.middleware,
            memeApi.middleware,
            paymentApi.middleware,
            plannerApi.middleware,
            questionApi.middleware
        ),
});

setupListeners(store.dispatch);
