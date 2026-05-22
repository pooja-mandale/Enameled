import { Platform } from 'react-native';

export const getServerUrl = () => {
    let url = '';
    if (process.env.EXPO_PUBLIC_API_URL) {
        url = process.env.EXPO_PUBLIC_API_URL.replace(/\/api\/v1\/?$/, '');
    } else {
        url = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
    }

    // Defensive fix for missing port
    if (url && !url.match(/:\d+/) && url.match(/\d+\.\d+\.\d+\.\d+/)) {
        url = url.replace(/(\d+\.\d+\.\d+\.\d+)/, '$1:5000');
    }
    return url;
};

export const getBaseUrl = () => {
    let url = process.env.EXPO_PUBLIC_API_URL;

    if (!url) {
        url = Platform.OS === 'android' ? 'http://10.0.2.2:5000/api/v1' : 'http://localhost:5000/api/v1';
    }

    // Defensive fix for missing port (Expo cache issues)
    if (url && !url.match(/:\d+/) && url.match(/\d+\.\d+\.\d+\.\d+/)) {
        console.warn(`[Config] Appending missing port 5000 to: ${url}`);
        url = url.replace(/(\d+\.\d+\.\d+\.\d+)/, '$1:5000');
    }

    console.log(`[Config] API Base URL: ${url}`);
    return url;
};
