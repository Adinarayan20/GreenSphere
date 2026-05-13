// lib/firebaseHelpers.ts
// Professional Firebase helper utilities for data management

import {
    doc,
    DocumentData,
    getDoc,
    serverTimestamp,
    setDoc,
    updateDoc
} from 'firebase/firestore';
import { auth, db } from './firebase';

/**
 * Clean object by removing undefined values
 * Firebase doesn't accept undefined - converts to null or removes
 */
export const cleanFirebaseData = (obj: any): any => {
    if (obj === null || obj === undefined) {
        return null;
    }

    if (Array.isArray(obj)) {
        return obj.map(item => cleanFirebaseData(item)).filter(item => item !== undefined);
    }

    if (typeof obj === 'object' && obj !== null) {
        const cleaned: any = {};
        Object.keys(obj).forEach(key => {
            const value = obj[key];
            if (value !== undefined) {
                cleaned[key] = cleanFirebaseData(value);
            }
        });
        return cleaned;
    }

    return obj;
};

/**
 * Ensure user document exists with proper structure
 */
export const ensureUserDocument = async (userId: string, userData?: {
    email?: string;
    displayName?: string;
    photoURL?: string;
}) => {
    try {
        const userRef = doc(db, 'users', userId);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            // Create new user document
            const newUserData = cleanFirebaseData({
                uid: userId,
                email: userData?.email || auth.currentUser?.email || '',
                displayName: userData?.displayName || auth.currentUser?.displayName || '',
                photoURL: userData?.photoURL || auth.currentUser?.photoURL || '',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                // Optional fields
                phone: '',
                address: '',
                preferences: {
                    language: 'en',
                    notifications: true,
                },
            });

            await setDoc(userRef, newUserData);
            console.log('✅ User document created:', userId);
        } else {
            // Update timestamp
            await updateDoc(userRef, {
                updatedAt: serverTimestamp(),
            });
        }
    } catch (error) {
        console.error('Error ensuring user document:', error);
        throw error;
    }
};

/**
 * Get user data safely
 */
export const getUserData = async (userId?: string): Promise<DocumentData | null> => {
    try {
        const uid = userId || auth.currentUser?.uid;
        if (!uid) return null;

        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
            return userSnap.data();
        }

        return null;
    } catch (error) {
        console.error('Error getting user data:', error);
        return null;
    }
};

/**
 * Update user profile
 */
export const updateUserProfile = async (updates: {
    displayName?: string;
    phone?: string;
    address?: string;
    photoURL?: string;
    preferences?: any;
}) => {
    try {
        const user = auth.currentUser;
        if (!user) {
            throw new Error('User not authenticated');
        }

        const userRef = doc(db, 'users', user.uid);
        const cleanedUpdates = cleanFirebaseData({
            ...updates,
            updatedAt: serverTimestamp(),
        });

        await updateDoc(userRef, cleanedUpdates);
        console.log('✅ User profile updated');

        return true;
    } catch (error) {
        console.error('Error updating user profile:', error);
        throw error;
    }
};

/**
 * Validate and sanitize cart item before saving to Firebase
 */
export const sanitizeCartItem = (item: any) => {
    return cleanFirebaseData({
        id: item.id || '',
        name: item.name || '',
        price: Number(item.price) || 0,
        quantity: Number(item.quantity) || 1,
        mode: item.mode === 'rent' ? 'rent' : 'buy',
        rentalPrice: item.mode === 'rent' ? Number(item.rentalPrice) || 0 : null,
        imageUrl: item.imageUrl || item.image || '',
    });
};

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

/**
 * Validate phone number (Indian format)
 */
export const isValidPhone = (phone: string): boolean => {
    const phoneRegex = /^[6-9]\d{9}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
};
