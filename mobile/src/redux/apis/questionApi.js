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
    tagTypes: ['PYQ', 'MCQ', 'NCERT', 'Questions'],
    endpoints: (builder) => ({
        // PYQs
        getPYQs: builder.query({
            query: (chapterId) => `/questions/chapter/${chapterId}/pyq`,
            providesTags: ['PYQ', 'Questions'],
        }),
        createPYQ: builder.mutation({
            query: ({ chapterId, formData, ...restBody }) => ({
                url: `/questions/chapter/${chapterId}/pyq`,
                method: 'POST',
                body: formData ? formData : restBody,
            }),
            invalidatesTags: ['PYQ'],
        }),
        updatePYQ: builder.mutation({
            query: ({ id, formData, ...restBody }) => ({
                url: `/questions/pyq/${id}`,
                method: 'PATCH',
                body: formData ? formData : restBody,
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
            providesTags: ['MCQ', 'Questions'],
        }),
        createMCQ: builder.mutation({
            query: ({ chapterId, formData, ...restBody }) => ({
                url: `/questions/chapter/${chapterId}/mcq`,
                method: 'POST',
                body: formData ? formData : restBody,
            }),
            invalidatesTags: ['MCQ'],
        }),
        updateMCQ: builder.mutation({
            query: ({ id, formData, ...restBody }) => ({
                url: `/questions/mcq/${id}`,
                method: 'PATCH',
                body: formData ? formData : restBody,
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

        // NCERT
        getNCERT: builder.query({
            query: (chapterId) => `/questions/chapter/${chapterId}/ncert`,
            providesTags: ['NCERT', 'Questions'],
        }),
        createNCERT: builder.mutation({
            query: ({ chapterId, formData, ...restBody }) => ({
                url: `/questions/chapter/${chapterId}/ncert`,
                method: 'POST',
                body: formData ? formData : restBody,
            }),
            invalidatesTags: ['NCERT'],
        }),
        updateNCERT: builder.mutation({
            query: ({ id, formData, ...restBody }) => ({
                url: `/questions/ncert/${id}`,
                method: 'PATCH',
                body: formData ? formData : restBody,
            }),
            invalidatesTags: ['NCERT'],
        }),
        deleteNCERT: builder.mutation({
            query: (id) => ({
                url: `/questions/ncert/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['NCERT'],
        }),

        // Unified Manual Update & Delete
        updateManualQuestion: builder.mutation({
            query: (formData) => ({
                url: `/admin-questions/manual`,
                method: 'PATCH',
                body: formData,
            }),
            invalidatesTags: ['Questions'],
        }),
        deleteManualQuestion: builder.mutation({
            query: ({ type, questionId, targetId }) => ({
                url: `/admin-questions/manual?type=${type}&questionId=${questionId}&targetId=${targetId || ''}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Questions'],
        }),
    }),
});

export const {
    useGetPYQsQuery,
    useCreatePYQMutation,
    useUpdatePYQMutation,
    useDeletePYQMutation,
    useGetMCQsQuery,
    useCreateMCQMutation,
    useUpdateMCQMutation,
    useDeleteMCQMutation,
    useGetNCERTQuery,
    useCreateNCERTMutation,
    useUpdateNCERTMutation,
    useDeleteNCERTMutation,
    useUpdateManualQuestionMutation,
    useDeleteManualQuestionMutation,
} = questionApi;
