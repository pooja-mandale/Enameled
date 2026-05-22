import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getBaseUrl } from '../../utils/config';

export const questionApi = createApi({
    reducerPath: 'questionApi',
    baseQuery: fetchBaseQuery({
        baseUrl: getBaseUrl(),
        prepareHeaders: (headers, { getState }) => {
            const token = getState().auth?.token;
            if (token) headers.set('authorization', `Bearer ${token}`);
            return headers;
        },
    }),
    tagTypes: ['PYQ', 'MCQ'],
    endpoints: (builder) => ({
        // PYQs
        getPYQs: builder.query({
            query: (chapterId) => `/questions/chapter/${chapterId}/pyq`,
            providesTags: ['PYQ'],
        }),
        createPYQ: builder.mutation({
            query: ({ chapterId, ...body }) => ({
                url: `/questions/chapter/${chapterId}/pyq`,
                method: 'POST',
                body,
            }),
            invalidatesTags: ['PYQ'],
        }),
        deletePYQ: builder.mutation({
            query: (id) => ({
                url: `/questions/pyq/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['PYQ'],
        }),

        // MCQs
        getMCQs: builder.query({
            query: (chapterId) => `/questions/chapter/${chapterId}/mcq`,
            providesTags: ['MCQ'],
        }),
        createMCQ: builder.mutation({
            query: ({ chapterId, ...body }) => ({
                url: `/questions/chapter/${chapterId}/mcq`,
                method: 'POST',
                body,
            }),
            invalidatesTags: ['MCQ'],
        }),
        deleteMCQ: builder.mutation({
            query: (id) => ({
                url: `/questions/mcq/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['MCQ'],
        }),
    }),
});

export const {
    useGetPYQsQuery,
    useCreatePYQMutation,
    useDeletePYQMutation,
    useGetMCQsQuery,
    useCreateMCQMutation,
    useDeleteMCQMutation,
} = questionApi;
