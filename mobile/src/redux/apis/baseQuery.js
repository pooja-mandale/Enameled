import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getBaseUrl } from '../../utils/config';
import { logout } from '../slices/authSlice';

export const rawBaseQuery = fetchBaseQuery({
    baseUrl: getBaseUrl(),
    prepareHeaders: (headers, { getState }) => {
        const token = getState().auth?.token;
        if (token) {
            headers.set('authorization', `Bearer ${token}`);
        }
        return headers;
    },
});

/**
 * Wraps the base query so that any 401 Unauthorized response or 'jwt expired' error
 * automatically clears the stored credentials and forces the user back to the Login screen.
 */
export const baseQueryWithReauth = async (args, api, extraOptions) => {
    const result = await rawBaseQuery(args, api, extraOptions);
    
    if (
        result?.error?.status === 401 ||
        result?.error?.data?.message === 'jwt expired' ||
        result?.error?.data?.message === 'Invalid token. Please log in again!' ||
        (typeof result?.error?.data?.message === 'string' && result.error.data.message.toLowerCase().includes('jwt'))
    ) {
        api.dispatch(logout());
    }
    
    return result;
};
