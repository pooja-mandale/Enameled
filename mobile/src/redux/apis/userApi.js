import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getBaseUrl } from '../../utils/config';



export const userApi = createApi({
    reducerPath: 'userApi',
    baseQuery: fetchBaseQuery({
        baseUrl: getBaseUrl(),
        prepareHeaders: (headers, { getState }) => {
            const token = getState().auth?.token;
            if (token) headers.set('authorization', `Bearer ${token}`);
            return headers;
        },
    }),
    tagTypes: ['User', 'Contact', 'DailyQuestion'],
    endpoints: (builder) => ({
        getAllUsers: builder.query({
            query: () => 'users',
            providesTags: ['User'],
        }),
        updateUser: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `users/${id}`,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['User'],
        }),
        getSystemStats: builder.query({
            query: () => 'reports/stats',
        }),
        getAttendanceQuestions: builder.query({
            query: () => 'daily-questions/practice',
            providesTags: ['DailyQuestion'],
        }),
        getAllDailyQuestions: builder.query({
            query: () => 'daily-questions',
            providesTags: ['DailyQuestion'],
        }),
        createDailyQuestion: builder.mutation({
            query: (body) => ({
                url: 'daily-questions',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['DailyQuestion'],
        }),
        deleteDailyQuestion: builder.mutation({
            query: (id) => ({
                url: `daily-questions/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['DailyQuestion'],
        }),
        markAttendance: builder.mutation({
            query: () => ({
                url: 'users/attendance/mark',
                method: 'POST',
            }),
            invalidatesTags: ['User'],
        }),
        contactUs: builder.mutation({
            query: (body) => ({
                url: 'contact',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Contact'],
        }),
        getAllInquiries: builder.query({
            query: () => 'contact',
            providesTags: ['Contact'],
        }),
        deleteInquiry: builder.mutation({
            query: (id) => ({
                url: `contact/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Contact'],
        }),
        updateMe: builder.mutation({
            query: (body) => ({
                url: 'users/updateMe',
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['User'],
        }),
    }),
});

export const {
    useGetAllUsersQuery,
    useUpdateUserMutation,
    useGetSystemStatsQuery,
    useGetAttendanceQuestionsQuery,
    useMarkAttendanceMutation,
    useContactUsMutation,
    useGetAllInquiriesQuery,
    useDeleteInquiryMutation,
    useUpdateMeMutation,
    useGetAllDailyQuestionsQuery,
    useCreateDailyQuestionMutation,
    useDeleteDailyQuestionMutation,
} = userApi;
