import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getBaseUrl } from '../../utils/config';



export const testApi = createApi({
    reducerPath: 'testApi',
    baseQuery: fetchBaseQuery({
        baseUrl: getBaseUrl(),
        prepareHeaders: (headers, { getState }) => {
            const token = getState().auth?.token;
            if (token) headers.set('authorization', `Bearer ${token}`);
            return headers;
        },
    }),
    tagTypes: ['Test', 'Question'],
    endpoints: (builder) => ({
        // TESTS
        getAllTests: builder.query({
            query: (params) => {
                let url = '/tests?';
                if (params?.chapterId) url += `chapterId=${params.chapterId}&`;
                if (params?.category) url += `category=${params.category}&`;
                return url;
            },
            providesTags: (result) =>
                result?.data?.tests
                    ? [...result.data.tests.map(({ _id }) => ({ type: 'Test', id: _id })), 'Test']
                    : ['Test'],
        }),
        getTest: builder.query({
            query: (id) => `/tests/${id}`,
            providesTags: (result, error, id) => [{ type: 'Test', id }, { type: 'Question', id }],
        }),
        createTest: builder.mutation({
            query: (body) => ({
                url: '/tests',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Test'],
        }),
        updateTest: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `/tests/${id}`,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: (result, error, { id }) => [{ type: 'Test', id }, 'Test'],
        }),
        deleteTest: builder.mutation({
            query: (id) => ({
                url: `/tests/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Test'],
        }),

        // QUESTIONS
        createQuestion: builder.mutation({
            query: ({ testId, ...body }) => ({
                url: `/tests/${testId}/questions`,
                method: 'POST',
                body,
            }),
            invalidatesTags: (result, error, { testId }) => [{ type: 'Test', id: testId }, { type: 'Question', id: testId }],
        }),
        updateQuestion: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `/tests/questions/${id}`,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['Test', 'Question'],
        }),
        deleteQuestion: builder.mutation({
            query: (id) => ({
                url: `/tests/questions/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Test'],
        }),
        // Student Methods
        submitTest: builder.mutation({
            query: ({ id, answers }) => ({
                url: `/tests/${id}/submit`,
                method: 'POST',
                body: { answers },
            }),
            invalidatesTags: ['Test']
        }),
        submitPractice: builder.mutation({
            query: (data) => ({
                url: '/tests/submit-practice',
                method: 'POST',
                body: data
            }),
            invalidatesTags: ['Test']
        }),
        getMyResults: builder.query({
            query: (params) => {
                let url = '/tests/my-results?';
                if (params?.chapterId) url += `chapterId=${params.chapterId}&`;
                if (params?.type) url += `type=${params.type}&`;
                return url;
            },
        }),
        getMockHierarchy: builder.query({
            query: (modNum) => `/tests/mock-hierarchy/${modNum}`,
            providesTags: ['Test'],
        }),
    }),
});

export const {
    useGetAllTestsQuery,
    useGetTestQuery,
    useCreateTestMutation,
    useUpdateTestMutation,
    useDeleteTestMutation,
    useCreateQuestionMutation,
    useUpdateQuestionMutation,
    useDeleteQuestionMutation,
    useSubmitTestMutation,
    useSubmitPracticeMutation,
    useGetMyResultsQuery,
    useGetMockHierarchyQuery,
} = testApi;
