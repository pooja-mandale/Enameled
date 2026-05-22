import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getBaseUrl } from '../../utils/config';



export const authApi = createApi({
    reducerPath: 'authApi',
    baseQuery: fetchBaseQuery({
        baseUrl: getBaseUrl(),
        prepareHeaders: (headers, { getState }) => {
            // If you store the token in your redux state, grab it here
            // const token = getState().auth.token;
            // if (token) headers.set('authorization', `Bearer ${token}`);
            return headers;
        },
    }),
    endpoints: (builder) => ({
        login: builder.mutation({
            query: (credentials) => ({
                url: '/auth/login', // Corrected to match server route
                method: 'POST',
                body: credentials,
            }),
        }),
        register: builder.mutation({
            query: (userData) => ({
                url: '/auth/signup', // Corrected to match server route
                method: 'POST',
                body: userData,
            }),
        }),
        sendOTP: builder.mutation({
            query: (phoneNumber) => ({
                url: '/auth/send-otp',
                method: 'POST',
                body: { phoneNumber },
            }),
        }),
    }),
});

export const { useLoginMutation, useRegisterMutation, useSendOTPMutation } = authApi;