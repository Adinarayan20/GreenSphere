// app/order/confirmed.tsx
// Order confirmation screen

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import {
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import i18n from '../../i18n';

export default function OrderConfirmed() {
    const router = useRouter();
    const params = useLocalSearchParams();

    const orderId = params.orderId as string;
    const paymentMethod = params.paymentMethod as string;
    const total = params.total ? parseFloat(params.total as string) : 0;
    const deliveryAddress = params.deliveryAddress ? JSON.parse(params.deliveryAddress as string) : null;

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Celebratory Success Icon */}
                <View style={styles.iconContainer}>
                    <View style={styles.iconPulse} />
                    <View style={styles.iconCircle}>
                        <Ionicons name="checkmark" size={64} color="#FFFFFF" />
                    </View>
                </View>

                {/* Title & Celebration */}
                <Text style={styles.title}>Order Placed!</Text>
                <Text style={styles.subtitle}>
                    {paymentMethod === 'cod'
                        ? "Your order is confirmed. Please keep the cash ready for delivery."
                        : i18n.t('payment_confirmation_message')}
                </Text>

                {/* Main Order Card */}
                <View style={styles.detailsCard}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.cardHeaderTitle}>Order Details</Text>
                        <Text style={styles.orderIdTag}>#{orderId?.slice(-6).toUpperCase()}</Text>
                    </View>
                    
                    <View style={styles.divider} />

                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Payment Mode</Text>
                        <Text style={styles.detailValue}>
                            {paymentMethod === 'cod' ? 'Cash on Delivery' :
                                paymentMethod === 'upi' ? 'UPI / NetBanking' :
                                    'Credit/Debit Card'}
                        </Text>
                    </View>

                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Total Amount</Text>
                        <Text style={styles.totalValue}>₹{total.toLocaleString('en-IN')}</Text>
                    </View>
                </View>

                {/* Delivery Information */}
                {deliveryAddress && (
                    <View style={styles.addressCard}>
                        <View style={styles.addressHeader}>
                            <View style={styles.locIcon}>
                                <Ionicons name="location" size={16} color="#10B981" />
                            </View>
                            <Text style={styles.addressTitle}>Shipping to</Text>
                        </View>
                        <View style={styles.addressContent}>
                            <Text style={styles.addressName}>{deliveryAddress.name}</Text>
                            <Text style={styles.addressText}>
                                {deliveryAddress.address}, {deliveryAddress.city}{'\n'}
                                {deliveryAddress.state} - {deliveryAddress.pincode}
                            </Text>
                            <View style={styles.phoneRow}>
                                <Ionicons name="call-outline" size={14} color="#6B7280" />
                                <Text style={styles.addressPhone}>{deliveryAddress.phone}</Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* Trust Banner */}
                <View style={styles.trustBanner}>
                    <Ionicons name="shield-checkmark" size={20} color="#059669" />
                    <Text style={styles.trustText}>GreenSphere Guarantee included with this order</Text>
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>

            {/* Fixed Footer Actions */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => router.replace('/tabs/home')}
                    activeOpacity={0.8}
                >
                    <Text style={styles.primaryButtonText}>Continue Shopping</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => router.replace('/orders')}
                    activeOpacity={0.7}
                >
                    <Text style={styles.secondaryButtonText}>View My Orders</Text>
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
        padding: 24,
        paddingBottom: 160,
        alignItems: 'center',
    },
    iconContainer: {
        marginTop: 60,
        marginBottom: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#1F2937',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 15,
    },
    iconPulse: {
        position: 'absolute',
        width: 130,
        height: 130,
        borderRadius: 65,
        backgroundColor: '#10B981',
        opacity: 0.1,
        zIndex: 1,
    },
    title: {
        fontSize: 32,
        fontWeight: '900',
        color: '#1F2937',
        marginBottom: 8,
        letterSpacing: -0.5,
    },
    subtitle: {
        fontSize: 16,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 40,
        paddingHorizontal: 12,
        lineHeight: 24,
    },
    detailsCard: {
        backgroundColor: '#F9FAFB',
        borderRadius: 24,
        padding: 24,
        width: '100%',
        marginBottom: 20,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    cardHeaderTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1F2937',
    },
    orderIdTag: {
        fontSize: 12,
        fontWeight: '700',
        color: '#6B7280',
        backgroundColor: '#E5E7EB',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
    },
    detailLabel: {
        fontSize: 14,
        color: '#6B7280',
        fontWeight: '600',
    },
    detailValue: {
        fontSize: 14,
        color: '#1F2937',
        fontWeight: '700',
    },
    totalValue: {
        fontSize: 16,
        color: '#10B981',
        fontWeight: '800',
    },
    divider: {
        height: 1,
        backgroundColor: '#E5E7EB',
        marginBottom: 4,
    },
    addressCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 24,
        width: '100%',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    addressHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    locIcon: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#D1FAE5',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    addressTitle: {
        fontSize: 15,
        fontWeight: '800',
        color: '#1F2937',
    },
    addressContent: {
        paddingLeft: 4,
    },
    addressName: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1F2937',
        marginBottom: 8,
    },
    addressText: {
        fontSize: 14,
        color: '#6B7280',
        lineHeight: 22,
        marginBottom: 12,
    },
    phoneRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    addressPhone: {
        fontSize: 14,
        color: '#1F2937',
        fontWeight: '600',
    },
    trustBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0FDF4',
        padding: 16,
        borderRadius: 16,
        width: '100%',
        gap: 12,
    },
    trustText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#065F46',
        flex: 1,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 24,
        paddingTop: 16,
        paddingBottom: 40,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    primaryButton: {
        backgroundColor: '#1F2937',
        padding: 18,
        borderRadius: 20,
        marginBottom: 12,
        alignItems: 'center',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    primaryButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '800',
    },
    secondaryButton: {
        padding: 16,
        alignItems: 'center',
    },
    secondaryButtonText: {
        color: '#6B7280',
        fontSize: 15,
        fontWeight: '700',
    },
});
