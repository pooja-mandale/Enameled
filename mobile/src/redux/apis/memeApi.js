import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getBaseUrl } from '../../utils/config';



export const memeApi = createApi({
    reducerPath: 'memeApi',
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
    tagTypes: ['Memes'],
    endpoints: (builder) => ({
        getMemes: builder.query({
            query: ({ page = 1, refresh = false }) =>
                `/memes?page=${page}&refresh=${refresh}`,
            // Always use the same cache key for the list
            serializeQueryArgs: ({ endpointName }) => {
                return endpointName;
            },
            // Merge incoming data with existing data
            merge: (currentCache, newItems, { arg }) => {
                if (arg.page === 1) {
                    return newItems;
                }

                const existingIds = new Set(currentCache.data.memes.map(m => m.id));
                const uniqueNewMemes = newItems.data.memes.filter(m => !existingIds.has(m.id));

                return {
                    ...newItems,
                    data: {
                        ...newItems.data,
                        memes: [...currentCache.data.memes, ...uniqueNewMemes]
                    }
                };
            },
            // Refetch when tags are invalidated
            providesTags: ['Memes'],
            // Don't refetch if the page is the same
            forceRefetch({ currentArg, previousArg }) {
                return currentArg?.page !== previousArg?.page || currentArg?.refresh !== previousArg?.refresh;
            },
        }),
        likeMeme: builder.mutation({
            query: (memeId) => ({
                url: `/memes/${memeId}/like`,
                method: 'POST',
            }),
            invalidatesTags: ['Memes'],
        }),
        markMemeAsSeen: builder.mutation({
            query: (memeId) => ({
                url: `/memes/${memeId}/seen`,
                method: 'POST',
            }),
        }),
        getFavorites: builder.query({
            query: () => '/memes/favorites',
        }),
        createMeme: builder.mutation({
            query: (formData) => ({
                url: '/memes/admin',
                method: 'POST',
                body: formData,
                // FormData headers are automatically handled
            }),
            invalidatesTags: ['Memes'],
        }),
        deleteMeme: builder.mutation({
            query: (id) => ({
                url: `/memes/admin/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Memes'],
        }),
    }),
});

export const {
    useGetMemesQuery,
    useLikeMemeMutation,
    useMarkMemeAsSeenMutation,
    useGetFavoritesQuery,
    useCreateMemeMutation,
    useDeleteMemeMutation
} = memeApi;
