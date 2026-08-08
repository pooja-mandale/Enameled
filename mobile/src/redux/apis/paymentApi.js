import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getBaseUrl } from '../../utils/config';



export const paymentApi = createApi({
    reducerPath: 'paymentApi',
    baseQuery: fetchBaseQuery({
        baseUrl: getBaseUrl(),
        prepareHeaders: (headers, { getState }) => {
            const token = getState().auth?.token;
            if (token) headers.set('authorization', `Bearer ${token}`);
            return headers;
        },
    }),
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
