import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getBaseUrl } from '../../utils/config';
import { logout } from '../slices/authSlice';

// ─── Base query with automatic 401 → logout handling ─────────────────────────
const rawBaseQuery = fetchBaseQuery({
    baseUrl: getBaseUrl(),
    prepareHeaders: (headers, { getState }) => {
        const token = getState().auth?.token;
        if (token) headers.set('authorization', `Bearer ${token}`);
        return headers;
    },
});

/**
 * Wraps the base query so that any 401 Unauthorized response
 * automatically clears the stored credentials and forces the
 * user back to the Login screen (handled by App.js token check).
 */
const baseQueryWithReauth = async (args, api, extraOptions) => {
    const result = await rawBaseQuery(args, api, extraOptions);
    if (result?.error?.status === 401) {
        // Token is expired or invalid — log the user out
        api.dispatch(logout());
    }
    return result;
};

export const authApi = createApi({
    reducerPath: 'authApi',
    baseQuery: baseQueryWithReauth,
    endpoints: (builder) => ({
        login: builder.mutation({
            query: (credentials) => ({
                url: '/auth/login',
                method: 'POST',
                body: credentials,
            }),
        }),
        register: builder.mutation({
            query: (userData) => ({
                url: '/auth/signup',
                method: 'POST',
                body: userData,
            }),
        }),
        forgotPassword: builder.mutation({
            query: (body) => ({
                url: '/auth/forgot-password',
                method: 'POST',
                body,
            }),
        }),
        verifyResetOTP: builder.mutation({
            query: (body) => ({
                url: '/auth/verifyResetOTP',
                method: 'POST',
                body,
            }),
        }),
        resetPassword: builder.mutation({
            query: (body) => ({
                url: '/auth/reset-password',
                method: 'POST',
                body,
            }),
        }),
    }),
});

export const {
    useLoginMutation,
    useRegisterMutation,
    useForgotPasswordMutation,
    useVerifyResetOTPMutation,
    useResetPasswordMutation,
} = authApi;
