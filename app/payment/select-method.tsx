// app/payment/select-method.tsx
// Payment method selection screen

import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import i18n from '../../i18n';
import { processPayment, updateOrderStatus } from '../../lib/paymentService';

type PaymentMethod = 'cod' | 'upi' | 'card';

const STORAGE_KEY = '@myapp_cart';

export default function SelectPaymentMethod() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
    const [loading, setLoading] = useState(false);

    // Parse cart items from params
    const cartItems = params.items ? JSON.parse(params.items as string) : [];
    const total = params.total ? parseFloat(params.total as string) : 0;

    const paymentMethods = [
        {
            id: 'cod' as PaymentMethod,
            name: i18n.t('cash_on_delivery'),
            icon: 'cash-outline',
            description: i18n.t('pay_when_delivered'),
            color: '#10B981',
        },
        {
            id: 'upi' as PaymentMethod,
            name: i18n.t('upi_payment'),
            icon: 'phone-portrait-outline',
            description: i18n.t('gpay_phonepe_paytm'),
            color: '#8B5CF6',
        },
        {
            id: 'card' as PaymentMethod,
            name: i18n.t('card_payment'),
            icon: 'card-outline',
            description: i18n.t('credit_debit_cards'),
            color: '#F59E0B',
        },
    ];

    const handleProceed = async () => {
        if (!selectedMethod) {
            Alert.alert(i18n.t('error'), i18n.t('select_payment_method'));
            return;
        }

        setLoading(true);

        try {
            if (selectedMethod === 'cod') {
                // Cash on Delivery
                const { createOrder } = await import('../../lib/paymentService');
                const orderId = await createOrder(cartItems, total);

                await updateOrderStatus(orderId, 'pending', {
                    razorpayPaymentId: 'COD',
                });

                await AsyncStorage.removeItem(STORAGE_KEY);

                router.replace({
                    pathname: '/order/confirmed',
                    params: {
                        orderId,
                        paymentMethod: 'cod',
                        total: total.toString(),
                        deliveryAddress: params.deliveryAddress as string,
                    },
                });
            } else if (selectedMethod === 'upi') {
                // UPI Demo
                const { createOrder } = await import('../../lib/paymentService');
                const orderId = await createOrder(cartItems, total);

                router.push({
                    pathname: '/payment/upi-demo',
                    params: {
                        orderId,
                        total: total.toString(),
                        items: params.items as string,
                        deliveryAddress: params.deliveryAddress as string,
                        paymentMethod: 'upi',
                    },
                });
            } else if (selectedMethod === 'card') {
                // Card Demo
                const { createOrder } = await import('../../lib/paymentService');
                const orderId = await createOrder(cartItems, total);

                router.push({
                    pathname: '/payment/card-demo',
                    params: {
                        orderId,
                        total: total.toString(),
                        items: params.items as string,
                        deliveryAddress: params.deliveryAddress as string,
                        paymentMethod: 'card',
                    },
                });
            }
        } catch (error) {
            console.error('Payment error:', error);
            Alert.alert(i18n.t('error'), i18n.t('error_generic'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Progress Stepper */}
                <View style={styles.stepperContainer}>
                    <View style={styles.step}>
                        <View style={[styles.stepDot, styles.stepDotActive]}>
                            <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                        </View>
                        <Text style={styles.stepTitleActive}>{i18n.t('cart')}</Text>
                    </View>
                    <View style={styles.stepLine} />
                    <View style={styles.step}>
                        <View style={[styles.stepDot, styles.stepDotActive]}>
                            <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                        </View>
                        <Text style={styles.stepTitleActive}>{i18n.t('delivery_address')}</Text>
                    </View>
                    <View style={styles.stepLine} />
                    <View style={styles.step}>
                        <View style={[styles.stepDot, styles.stepDotActive]}>
                            <Text style={styles.stepNumber}>3</Text>
                        </View>
                        <Text style={styles.stepTitleActive}>{i18n.t('payment_successful')}</Text>
                    </View>
                </View>

                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1F2937" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{i18n.t('select_payment_method')}</Text>
                    <View style={{ width: 40 }} />
                </View>

                {/* Order Summary */}
                <View style={styles.summarySection}>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>Price ({cartItems.length} items)</Text>
                        <Text style={styles.priceValue}>₹{total.toLocaleString('en-IN')}</Text>
                    </View>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>Delivery Charges</Text>
                        <Text style={[styles.priceValue, { color: '#10B981' }]}>FREE</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.priceRow}>
                        <Text style={styles.totalLabel}>Total Payable</Text>
                        <Text style={styles.totalValue}>₹{total.toLocaleString('en-IN')}</Text>
                    </View>
                </View>

                {/* Payment Methods */}
                <Text style={styles.sectionTitle}>{i18n.t('choose_payment_method')}</Text>

                {paymentMethods.map((method) => (
                    <TouchableOpacity
                        key={method.id}
                        style={[
                            styles.methodCard,
                            selectedMethod === method.id && styles.methodCardSelected,
                        ]}
                        onPress={() => setSelectedMethod(method.id)}
                        activeOpacity={0.7}
                    >
                        <View style={[styles.iconContainer, { backgroundColor: method.color + '20' }]}>
                            <Ionicons name={method.icon as any} size={28} color={method.color} />
                        </View>

                        <View style={styles.methodInfo}>
                            <Text style={styles.methodName}>{method.name}</Text>
                            <Text style={styles.methodDescription}>{method.description}</Text>
                            {method.id === 'upi' && (
                                <View style={styles.offerBadge}>
                                    <Text style={styles.offerText}>Upto ₹50 Cashback</Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.radioButton}>
                            {selectedMethod === method.id && (
                                <View style={styles.radioButtonInner} />
                            )}
                        </View>
                    </TouchableOpacity>
                ))}

                {/* Info Banner */}
                <View style={styles.infoBanner}>
                    <Ionicons name="information-circle" size={20} color="#3B82F6" />
                    <Text style={styles.infoText}>{i18n.t('secure_payment_info')}</Text>
                </View>
            </ScrollView>

            {/* Proceed Button */}
            <View style={styles.footer}>
                <View style={styles.priceContainer}>
                    <Text style={styles.priceDetail}>₹{total.toLocaleString('en-IN')}</Text>
                    <Text style={styles.viewDetails}>View Price Details</Text>
                </View>
                <TouchableOpacity
                    style={[styles.proceedButton, !selectedMethod && styles.proceedButtonDisabled]}
                    onPress={handleProceed}
                    disabled={!selectedMethod || loading}
                    activeOpacity={0.85}
                >
                    <Text style={styles.proceedButtonText}>
                        {loading ? i18n.t('processing') : i18n.t('proceed')}
                    </Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    scrollContent: {
        paddingTop: 12,
        paddingBottom: 120,
    },
    stepperContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        marginBottom: 16,
    },
    step: {
        alignItems: 'center',
    },
    stepDot: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: '#E5E7EB',
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepDotActive: {
        backgroundColor: '#1F2937',
    },
    stepNumber: {
        fontSize: 10,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    stepTitleActive: {
        fontSize: 10,
        color: '#1F2937',
        fontWeight: '700',
        marginTop: 4,
    },
    stepLine: {
        width: 40,
        height: 2,
        backgroundColor: '#E5E7EB',
        marginHorizontal: 8,
        marginBottom: 14,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1F2937',
    },
    summarySection: {
        backgroundColor: '#F9FAFB',
        marginHorizontal: 20,
        padding: 20,
        borderRadius: 16,
        marginBottom: 32,
    },
    priceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    priceLabel: {
        fontSize: 14,
        color: '#6B7280',
    },
    priceValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1F2937',
    },
    divider: {
        height: 1,
        backgroundColor: '#E5E7EB',
        marginVertical: 12,
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '800',
        color: '#1F2937',
    },
    totalValue: {
        fontSize: 18,
        fontWeight: '800',
        color: '#3BB143',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1F2937',
        marginBottom: 16,
        paddingHorizontal: 20,
    },
    methodCard: {
        backgroundColor: '#FFFFFF',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 18,
        marginHorizontal: 20,
        borderRadius: 16,
        marginBottom: 16,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
    },
    methodCardSelected: {
        borderColor: '#3BB143',
        backgroundColor: '#FFFFFF',
        shadowColor: '#3BB143',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    methodInfo: {
        flex: 1,
    },
    methodName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1F2937',
        marginBottom: 2,
    },
    methodDescription: {
        fontSize: 12,
        color: '#6B7280',
    },
    offerBadge: {
        backgroundColor: '#D1FAE5',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        alignSelf: 'flex-start',
        marginTop: 6,
    },
    offerText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#065F46',
    },
    radioButton: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: '#D1D5DB',
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioButtonSelected: {
        borderColor: '#3BB143',
    },
    radioButtonInner: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#3BB143',
    },
    infoBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0F9FF',
        padding: 14,
        borderRadius: 12,
        marginHorizontal: 20,
        marginTop: 8,
        borderWidth: 1,
        borderColor: '#E0F2FE',
    },
    infoText: {
        flex: 1,
        marginLeft: 10,
        fontSize: 12,
        color: '#0369A1',
        fontWeight: '500',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    priceContainer: {
        flex: 1,
    },
    priceDetail: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1F2937',
    },
    viewDetails: {
        fontSize: 12,
        color: '#3BB143',
        fontWeight: '600',
    },
    proceedButton: {
        backgroundColor: '#1F2937',
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 12,
        alignItems: 'center',
    },
    proceedButtonDisabled: {
        backgroundColor: '#9CA3AF',
    },
    proceedButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },
});
