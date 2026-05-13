// constants/config.ts
// Centralized configuration management using environment variables

/**
 * Firebase configuration from environment variables
 */
export const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

/**
 * External API keys
 */
export const API_KEYS = {
    newsApi: process.env.EXPO_PUBLIC_NEWS_API_KEY || '',
    openWeatherApi: process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY || 'bd5e378503939ddaee76f12ad7a97608',
};

/**
 * Payment Gateway Configuration (Razorpay)
 */
export const PAYMENT_CONFIG = {
    razorpayKeyId: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || '',
    razorpayKeySecret: process.env.EXPO_PUBLIC_RAZORPAY_KEY_SECRET || '',
};

/**
 * Validate that all required environment variables are present
 */
export const validateConfig = () => {
    const required = [
        'EXPO_PUBLIC_FIREBASE_API_KEY',
        'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
        'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
        'EXPO_PUBLIC_NEWS_API_KEY',
    ];

    const missing = required.filter(key => !process.env[key]);

    if (missing.length > 0) {
        console.error('Missing required environment variables:', missing);
        // In development, show a warning. In production, you might want to throw an error.
        if (__DEV__) {
            console.warn('⚠️ Some environment variables are missing. Please check your .env file.');
        }
    }

    return missing.length === 0;
};

// Validate on load in development
if (__DEV__) {
    validateConfig();
}
