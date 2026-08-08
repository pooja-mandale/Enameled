import { Platform } from 'react-native';

export const getServerUrl = () => {
    let url = process.env.EXPO_PUBLIC_API_URL || '';
    if (url) {
        // Remove /api, /api/v1, /api/v2 etc from the end to get the server root
        url = url.replace(/\/api(\/v\d+)?\/?$/, '');
    } else {
        url = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
    }

    if (url && !url.match(/:\d+/) && url.match(/\d+\.\d+\.\d+\.\d+/)) {
        url = url.replace(/(\d+\.\d+\.\d+\.\d+)/, '$1:5000');
    }
    return url;
};

export const getBaseUrl = () => {
    let url = process.env.EXPO_PUBLIC_API_URL || '';
    if (!url) {
        url = Platform.OS === 'android' ? 'http://10.0.2.2:5000/api/v1' : 'http://localhost:5000/api/v1';
    }

    if (url && !url.match(/:\d+/) && url.match(/\d+\.\d+\.\d+\.\d+/)) {
        url = url.replace(/(\d+\.\d+\.\d+\.\d+)/, '$1:5000');
    }
    return url;
};
