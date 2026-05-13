// lib/paymentService.ts
// Payment service for Razorpay integration and order management

import {
    collection,
    doc,
    getDoc,
    serverTimestamp,
    setDoc,
    Timestamp,
    updateDoc
} from 'firebase/firestore';
import RazorpayCheckout from 'react-native-razorpay';
import { PAYMENT_CONFIG } from '../constants/config';
import { auth, db } from './firebase';
import { cleanFirebaseData, sanitizeCartItem } from './firebaseHelpers';

// Type definitions
export interface CartItem {
    id: string;
    name: string;
    price: number;
    quantity: number;
    mode: 'buy' | 'rent';
    rentalPrice?: number;
    rentalDuration?: number; // Days for which the equipment is rented
    lateFinePerDay?: number; // Fine per day if late
    imageUrl?: string;
}

export interface Order {
    id: string;
    userId: string;
    items: CartItem[];
    total: number;
    status: 'pending' | 'paid' | 'failed' | 'cancelled';
    paymentId?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    createdAt: Timestamp;
    updatedAt: Timestamp;
}

export interface PaymentOptions {
    name?: string;
    email?: string;
    contact?: string;
}

/**
 * Calculate total amount from cart items
 */
export const calculateTotal = (items: CartItem[]): number => {
    return items.reduce((total, item) => {
        const itemPrice = item.mode === 'rent' && item.rentalPrice
            ? item.rentalPrice
            : item.price;
        return total + (itemPrice * item.quantity);
    }, 0);
};

/**
 * Generate unique order ID
 */
const generateOrderId = (): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `ORD${timestamp}${random}`;
};

/**
 * Create or update order in Firebase under user's orders subcollection
 * This ensures orders are stored per user, not as separate documents
 */
export const createOrder = async (items: CartItem[], total: number): Promise<string> => {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const orderId = generateOrderId();

    // Store order under users/{userId}/orders/{orderId}
    const orderRef = doc(db, 'users', user.uid, 'orders', orderId);

    // Clean and sanitize items
    const cleanedItems = items.map(sanitizeCartItem);

    const orderData = cleanFirebaseData({
        userId: user.uid,
        items: cleanedItems,
        total,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });

    await setDoc(orderRef, orderData);

    return orderId;
};

/**
 * Update order status after payment
 */
export const updateOrderStatus = async (
    orderId: string,
    status: Order['status'],
    paymentDetails?: {
        razorpayPaymentId?: string;
        razorpayOrderId?: string;
        razorpaySignature?: string;
    }
): Promise<void> => {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const orderRef = doc(db, 'users', user.uid, 'orders', orderId);

    const updateData: any = {
        status,
        updatedAt: serverTimestamp(),
    };

    if (paymentDetails) {
        if (paymentDetails.razorpayPaymentId) {
            updateData.paymentId = paymentDetails.razorpayPaymentId;
            updateData.razorpayPaymentId = paymentDetails.razorpayPaymentId;
        }
        if (paymentDetails.razorpayOrderId) {
            updateData.razorpayOrderId = paymentDetails.razorpayOrderId;
        }
        if (paymentDetails.razorpaySignature) {
            updateData.razorpaySignature = paymentDetails.razorpaySignature;
        }
    }

    // Clean data to remove any remaining undefined values
    const cleanedData = cleanFirebaseData(updateData);
    await updateDoc(orderRef, cleanedData);
};

/**
 * Initiate Razorpay payment
 */
export const initiatePayment = async (
    amount: number,
    orderId: string,
    options?: PaymentOptions
): Promise<{ success: boolean; paymentId?: string; error?: any }> => {
    try {
        const rzpOptions = {
            description: `Order #${orderId}`,
            image: 'https://cdn.expo.dev/static/favicon.ico', // GreenSphere logo placeholder
            currency: 'INR',
            key: PAYMENT_CONFIG.razorpayKeyId,
            amount: Math.round(amount * 100), // Convert to paise (smallest currency unit)
            name: 'GreenSphere',
            order_id: orderId,
            prefill: {
                email: options?.email || auth.currentUser?.email || '',
                contact: options?.contact || '',
                name: options?.name || auth.currentUser?.displayName || '',
            },
            theme: { color: '#3BB143' }, // Your app's primary color
        };

        const data = await RazorpayCheckout.open(rzpOptions);

        // Payment successful
        return {
            success: true,
            paymentId: data.razorpay_payment_id,
        };
    } catch (error: any) {
        // Payment failed or cancelled
        return {
            success: false,
            error,
        };
    }
};

/**
 * Complete payment flow: create order, initiate payment, update status
 */
export const processPayment = async (
    items: CartItem[],
    options?: PaymentOptions
): Promise<{ success: boolean; orderId?: string; error?: any }> => {
    try {
        // 1. Calculate total
        const total = calculateTotal(items);

        // 2. Create order in Firebase
        const orderId = await createOrder(items, total);

        // 3. Initiate Razorpay payment
        const paymentResult = await initiatePayment(total, orderId, options);

        if (paymentResult.success && paymentResult.paymentId) {
            // 4. Update order status to paid
            await updateOrderStatus(orderId, 'paid', {
                razorpayPaymentId: paymentResult.paymentId,
                razorpayOrderId: orderId,
            });

            return {
                success: true,
                orderId,
            };
        } else {
            // Payment failed - update order status
            await updateOrderStatus(orderId, 'failed');

            return {
                success: false,
                error: paymentResult.error,
            };
        }
    } catch (error) {
        console.error('Payment process error:', error);
        return {
            success: false,
            error,
        };
    }
};

/**
 * Get user's orders
 */
export const getUserOrders = async (): Promise<Order[]> => {
    const user = auth.currentUser;
    if (!user) {
        return [];
    }

    try {
        const ordersRef = collection(db, 'users', user.uid, 'orders');
        const { getDocs, query, orderBy } = await import('firebase/firestore');
        const q = query(ordersRef, orderBy('createdAt', 'desc'));
        const snapshot = await getDocs(q);

        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data() as Omit<Order, 'id'>,
        }));
    } catch (error) {
        console.error('Error fetching orders:', error);
        return [];
    }
};

/**
 * Get specific order details
 */
export const getOrderDetails = async (orderId: string): Promise<Order | null> => {
    const user = auth.currentUser;
    if (!user) {
        return null;
    }

    try {
        const orderRef = doc(db, 'users', user.uid, 'orders', orderId);
        const orderSnap = await getDoc(orderRef);

        if (orderSnap.exists()) {
            return {
                id: orderSnap.id,
                ...orderSnap.data() as Omit<Order, 'id'>,
            };
        }

        return null;
    } catch (error) {
        console.error('Error fetching order:', error);
        return null;
    }
};
