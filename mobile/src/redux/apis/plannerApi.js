import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getBaseUrl } from '../../utils/config';



export const plannerApi = createApi({
    reducerPath: 'plannerApi',
    baseQuery: fetchBaseQuery({
        baseUrl: getBaseUrl(),
        prepareHeaders: (headers, { getState }) => {
            const token = getState().auth.token;
            if (token) {
                headers.set('authorization', `Bearer ${token}`);
            }
            return headers;
        },
    }),
    tagTypes: ['PlannerTask'],
    endpoints: (builder) => ({
        getPlannerTasks: builder.query({
            query: (date) => `/planner?date=${date}`,
            providesTags: ['PlannerTask'],
        }),
        getRoadmap: builder.query({
            query: () => `/planner?roadmap=true`,
            providesTags: ['PlannerTask'],
        }),
        createPlannerTask: builder.mutation({
            query: (body) => ({
                url: '/planner',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['PlannerTask'],
        }),
        updatePlannerTask: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `/planner/${id}`,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['PlannerTask'],
        }),
        deletePlannerTask: builder.mutation({
            query: (id) => ({
                url: `/planner/${id}`,
                method: 'DELETE',
            }),
            async onQueryStarted(id, { dispatch, queryFulfilled }) {
                const patchResult = dispatch(
                    plannerApi.util.updateQueryData('getRoadmap', undefined, (draft) => {
                        if (draft?.data?.tasks) {
                            draft.data.tasks = draft.data.tasks.filter(t => t._id !== id);
                        }
                    })
                );
                try {
                    await queryFulfilled;
                } catch {
                    patchResult.undo();
                }
            },
            invalidatesTags: ['PlannerTask'],
        }),
        resetPlannerTasks: builder.mutation({
            query: () => ({
                url: '/planner/reset',
                method: 'DELETE',
            }),
            invalidatesTags: ['PlannerTask'],
        }),
    }),
});

export const {
    useGetPlannerTasksQuery,
    useGetRoadmapQuery,
    useCreatePlannerTaskMutation,
    useUpdatePlannerTaskMutation,
    useDeletePlannerTaskMutation,
    useResetPlannerTasksMutation,
} = plannerApi;
