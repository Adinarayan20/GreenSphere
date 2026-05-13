// app/payment/success.tsx
// Payment success screen

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import {
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import i18n from '../../i18n';

export default function PaymentSuccess() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const orderId = params.orderId as string;
    const paymentMethod = params.paymentMethod as string;
    const deliveryAddress = params.deliveryAddress ? JSON.parse(params.deliveryAddress as string) : null;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <View style={styles.iconContainer}>
                    <Ionicons name="checkmark-circle" size={100} color="#3BB143" />
                </View>

                <Text style={styles.title}>{i18n.t('order_confirmed')}</Text>
                <Text style={styles.message}>{i18n.t('order_confirmation_message')}</Text>

                {/* Order Details Card */}
                <View style={styles.detailsCard}>
                    {orderId && (
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>{i18n.t('order_id')}:</Text>
                            <Text style={styles.detailValue}>{orderId}</Text>
                        </View>
                    )}

                    {paymentMethod && (
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>{i18n.t('payment_method')}:</Text>
                            <Text style={styles.detailValue}>
                                {paymentMethod === 'cod' ? i18n.t('cash_on_delivery') :
                                    paymentMethod === 'upi' ? i18n.t('upi_payment') :
                                        i18n.t('card_payment')}
                            </Text>
                        </View>
                    )}

                    {deliveryAddress && (
                        <>
                            <View style={styles.divider} />
                            <Text style={styles.addressTitle}>{i18n.t('delivery_to')}:</Text>
                            <Text style={styles.addressName}>{deliveryAddress.name}</Text>
                            <Text style={styles.addressText}>
                                {deliveryAddress.address}, {deliveryAddress.city}
                            </Text>
                            <Text style={styles.addressText}>
                                {deliveryAddress.state} - {deliveryAddress.pincode}
                            </Text>
                            <Text style={styles.addressPhone}>
                                {i18n.t('phone')}: {deliveryAddress.phone}
                            </Text>
                        </>
                    )}
                </View>

                {/* Success Message */}
                <View style={styles.confirmationBox}>
                    <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                    <Text style={styles.confirmationText}>
                        {paymentMethod === 'cod'
                            ? i18n.t('cod_confirmation_message')
                            : i18n.t('payment_confirmation_message')}
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.button}
                    onPress={() => router.replace('/tabs/home')}
                    activeOpacity={0.85}
                >
                    <Text style={styles.buttonText}>{i18n.t('continue_shopping')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => router.replace('/tabs/home')}
                    activeOpacity={0.85}
                >
                    <Text style={styles.secondaryButtonText}>{i18n.t('back_to_home')}</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFB',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    iconContainer: {
        marginBottom: 32,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        color: '#1F2937',
        marginBottom: 12,
        textAlign: 'center',
    },
    message: {
        fontSize: 16,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 24,
    },
    detailsCard: {
        backgroundColor: '#FFFFFF',
        padding: 20,
        borderRadius: 12,
        marginBottom: 16,
        width: '100%',
        maxWidth: 400,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    detailLabel: {
        fontSize: 14,
        color: '#6B7280',
    },
    detailValue: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1F2937',
    },
    divider: {
        height: 1,
        backgroundColor: '#E5E7EB',
        marginVertical: 16,
    },
    addressTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#6B7280',
        marginBottom: 8,
    },
    addressName: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1F2937',
        marginBottom: 4,
    },
    addressText: {
        fontSize: 14,
        color: '#4B5563',
        marginBottom: 2,
        lineHeight: 20,
    },
    addressPhone: {
        fontSize: 14,
        color: '#374151',
        marginTop: 4,
        fontWeight: '600',
    },
    confirmationBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0FDF4',
        padding: 16,
        borderRadius: 12,
        marginBottom: 24,
        width: '100%',
        maxWidth: 400,
        borderWidth: 1,
        borderColor: '#BBF7D0',
    },
    confirmationText: {
        flex: 1,
        marginLeft: 12,
        fontSize: 13,
        color: '#166534',
        lineHeight: 18,
        fontWeight: '500',
    },
    orderInfo: {
        backgroundColor: '#FFFFFF',
        padding: 20,
        borderRadius: 12,
        marginBottom: 32,
        width: '100%',
        maxWidth: 400,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
    },
    orderLabel: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 8,
    },
    orderId: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1F2937',
    },
    button: {
        backgroundColor: '#3BB143',
        paddingVertical: 16,
        paddingHorizontal: 48,
        borderRadius: 12,
        marginBottom: 12,
        width: '100%',
        maxWidth: 400,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
        textAlign: 'center',
    },
    secondaryButton: {
        paddingVertical: 16,
        paddingHorizontal: 48,
        borderRadius: 12,
        width: '100%',
        maxWidth: 400,
        borderWidth: 2,
        borderColor: '#3BB143',
    },
    secondaryButtonText: {
        color: '#3BB143',
        fontSize: 16,
        fontWeight: '700',
        textAlign: 'center',
    },
});
