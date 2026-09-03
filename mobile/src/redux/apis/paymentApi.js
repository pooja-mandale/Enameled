import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from './baseQuery';

export const paymentApi = createApi({
    reducerPath: 'paymentApi',
    baseQuery: baseQueryWithReauth,
    endpoints: (builder) => ({
        createOrder: builder.mutation({
            query: (body) => ({
                url: '/payment/create-order',
                method: 'POST',
                body,
            }),
        }),
        verifyPayment: builder.mutation({
            query: (body) => ({
                url: '/payment/verify',
                method: 'POST',
                body,
            }),
        }),
    }),
});

export const {
    useCreateOrderMutation,
    useVerifyPaymentMutation,
} = paymentApi;
