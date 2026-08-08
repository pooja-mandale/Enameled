import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getBaseUrl } from '../../utils/config';
import { logout } from '../slices/authSlice';

const rawBaseQuery = fetchBaseQuery({
    baseUrl: getBaseUrl(),
    prepareHeaders: (headers, { getState }) => {
        const token = getState().auth?.token;
        if (token) headers.set('authorization', `Bearer ${token}`);
        return headers;
    },
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
    const result = await rawBaseQuery(args, api, extraOptions);
    if (result?.error?.status === 401) {
        api.dispatch(logout());
    }
    return result;
};

export const userApi = createApi({
    reducerPath: 'userApi',
    baseQuery: baseQueryWithReauth,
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
        updateDailyQuestion: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `daily-questions/${id}`,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['DailyQuestion'],
        }),
        markAttendance: builder.mutation({
            query: (body) => ({
                url: 'users/attendance/mark',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['User'],
        }),
        saveProgress: builder.mutation({
            query: (body) => ({
                url: 'users/save-progress',
                method: 'POST',
                body,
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
        updatePassword: builder.mutation({
            query: (body) => ({
                url: 'users/updateMyPassword',
                method: 'PATCH',
                body,
            }),
        }),
        getUserActivity: builder.query({
            query: (id) => id ? `users/activity/${id}` : `users/activity/me`,
            providesTags: ['User'],
        }),
        updateFcmToken: builder.mutation({
            query: (body) => ({
                url: 'users/updateFcmToken',
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['User'],
        }),
        triggerStreakReminder: builder.mutation({
            query: () => ({
                url: 'users/trigger-streak-reminder',
                method: 'POST',
            }),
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
    useUpdatePasswordMutation,
    useGetAllDailyQuestionsQuery,
    useCreateDailyQuestionMutation,
    useDeleteDailyQuestionMutation,
    useUpdateDailyQuestionMutation,
    useGetUserActivityQuery,
    useSaveProgressMutation,
    useUpdateFcmTokenMutation,
    useTriggerStreakReminderMutation
} = userApi;
