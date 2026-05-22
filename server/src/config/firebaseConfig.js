import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
// Import the compatibility layer to satisfy older Expo libraries
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';

const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

let app;
if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY_HERE") {
    // 1. Initialize Modular SDK (v9+)
    if (getApps().length === 0) {
        app = initializeApp(firebaseConfig);
    } else {
        app = getApps()[0];
    }

    // 2. Initialize Compatibility Layer (v8 style) for Expo libraries
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
} else {
    console.warn("Firebase configuration is missing or using placeholders. Phone verification will not work.");
    app = getApps().length > 0 ? getApps()[0] : null;
}

const auth = app ? getAuth(app) : null;

export { auth };
export default app;
