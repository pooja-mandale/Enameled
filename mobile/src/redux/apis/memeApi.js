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
                return {
                    ...newItems,
                    data: {
                        ...newItems.data,
                        memes: [...currentCache.data.memes, ...newItems.data.memes]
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
        }),
        getFavorites: builder.query({
            query: () => '/memes/favorites',
        }),
    }),
});

export const {
    useGetMemesQuery,
    useLikeMemeMutation,
    useGetFavoritesQuery
} = memeApi;
