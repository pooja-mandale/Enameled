import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getBaseUrl } from '../../utils/config';



export const contentApi = createApi({
    reducerPath: 'contentApi',
    baseQuery: fetchBaseQuery({
        baseUrl: getBaseUrl(),
        prepareHeaders: (headers, { getState }) => {
            // Get token from auth state
            const token = getState().auth?.token;
            // Depending on how auth slice is structured, it might be getState().auth.token or similar
            // Assuming 'auth' contains the user/token info.
            if (token) headers.set('authorization', `Bearer ${token}`);
            return headers;
        },
    }),
    tagTypes: ['Subject', 'Volume', 'Chapter', 'Material', 'Blog'],
    endpoints: (builder) => ({
        // SUBJECTS
        getAllSubjects: builder.query({
            query: () => 'content/subjects',
            providesTags: ['Subject'],
        }),
        createSubject: builder.mutation({
            query: (body) => ({
                url: 'content/subjects',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Subject'],
        }),
        updateSubject: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `content/subjects/${id}`,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['Subject'],
        }),
        deleteSubject: builder.mutation({
            query: (id) => ({
                url: `content/subjects/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Subject'],
        }),

        // VOLUMES
        getVolumesBySubject: builder.query({
            query: (subjectId) => `volumes?subjectId=${subjectId}`,
            providesTags: ['Volume'],
        }),
        createVolume: builder.mutation({
            query: (body) => ({
                url: 'volumes',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Volume'],
        }),
        updateVolume: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `volumes/${id}`,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['Volume'],
        }),
        deleteVolume: builder.mutation({
            query: (id) => ({
                url: `volumes/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Volume'],
        }),

        // CHAPTERS
        getAllChapters: builder.query({
            query: () => 'content/chapters',
            providesTags: ['Chapter'],
        }),
        getChaptersBySubject: builder.query({
            query: (subjectId) => `content/subjects/${subjectId}/chapters`,
            providesTags: ['Chapter'],
        }),
        getChaptersByVolume: builder.query({
            query: (volumeId) => `volumes/${volumeId}/chapters`, // If we use nested routes, or just filter
            providesTags: ['Chapter'],
        }),
        createChapter: builder.mutation({
            query: (body) => ({
                url: 'content/chapters',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Chapter'],
        }),
        createChapterForVolume: builder.mutation({
            query: ({ volumeId, ...body }) => ({
                url: `volumes/${volumeId}/chapters`, // Need to ensure this exists on backend if used
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Chapter'],
        }),
        createChapterForSubject: builder.mutation({
            query: ({ subjectId, ...body }) => ({
                url: `content/subjects/${subjectId}/chapters`,
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Chapter'],
        }),
        updateChapter: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `content/chapters/${id}`,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['Chapter'],
        }),
        deleteChapter: builder.mutation({
            query: (id) => ({
                url: `content/chapters/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Chapter'],
        }),
        // MATERIALS
        getMaterialsByChapter: builder.query({
            query: (chapterId) => `content/chapters/${chapterId}/materials`,
            providesTags: ['Material'],
        }),
        uploadMaterial: builder.mutation({
            query: ({ chapterId, formData }) => ({
                url: `content/chapters/${chapterId}/materials`,
                method: 'POST',
                body: formData,
            }),
            invalidatesTags: ['Material', 'Chapter'],
        }),
        updateMaterial: builder.mutation({
            query: ({ id, formData }) => ({
                url: `content/materials/${id}`,
                method: 'PATCH',
                body: formData,
            }),
            invalidatesTags: ['Material', 'Chapter'],
        }),
        deleteMaterial: builder.mutation({
            query: (id) => ({
                url: `content/materials/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Material', 'Chapter'],
        }),
        // BLOGS
        getAllBlogs: builder.query({
            query: () => 'blogs',
            providesTags: ['Blog'],
        }),
        getBlog: builder.query({
            query: (id) => `blogs/${id}`,
            providesTags: ['Blog'],
        }),
        createBlog: builder.mutation({
            query: (body) => ({
                url: 'blogs',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Blog'],
        }),
        updateBlog: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `blogs/${id}`,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['Blog'],
        }),
        deleteBlog: builder.mutation({
            query: (id) => ({
                url: `blogs/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Blog'],
        }),
        // ... inside your contentApi endpoints builder
        getAllMaterials: builder.query({
            query: () => 'content/materials', // You might need to create this route on backend
            providesTags: ['Material'],
        }),
    }),
});

export const {
    useGetAllSubjectsQuery,
    useCreateSubjectMutation,
    useUpdateSubjectMutation,
    useDeleteSubjectMutation,
    useGetVolumesBySubjectQuery,
    useCreateVolumeMutation,
    useUpdateVolumeMutation,
    useDeleteVolumeMutation,
    useGetAllChaptersQuery,
    useGetChaptersBySubjectQuery,
    useGetChaptersByVolumeQuery,
    useCreateChapterMutation,
    useCreateChapterForVolumeMutation,
    useCreateChapterForSubjectMutation,
    useUpdateChapterMutation,
    useDeleteChapterMutation,
    useGetMaterialsByChapterQuery,
    useUploadMaterialMutation,
    useUpdateMaterialMutation,
    useDeleteMaterialMutation,
    useGetAllBlogsQuery,
    useGetBlogQuery,
    useCreateBlogMutation,
    useUpdateBlogMutation,
    useDeleteBlogMutation,
} = contentApi;
