// app/payment/upi-demo.tsx
// Demo UPI QR code screen

import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import i18n from '../../i18n';
import { updateOrderStatus } from '../../lib/paymentService';

const STORAGE_KEY = '@myapp_cart';

export default function UpiDemo() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [timer, setTimer] = useState(300); // 5 minutes in seconds

    const cartItems = params.items ? JSON.parse(params.items as string) : [];
    const total = params.total ? parseFloat(params.total as string) : 0;
    const orderId = params.orderId as string;

    useEffect(() => {
        const interval = setInterval(() => {
            setTimer((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const formatTimer = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const handleSimulation = async () => {
        setLoading(true);
        
        setTimeout(async () => {
            try {
                await updateOrderStatus(orderId, 'paid', {
                    razorpayPaymentId: 'UPI_DEMO_' + Date.now(),
                });

                await AsyncStorage.removeItem(STORAGE_KEY);
                
                setSuccess(true);
                setLoading(false);

                setTimeout(() => {
                    router.replace({
                        pathname: '/order/confirmed',
                        params: { 
                            orderId,
                            total: total.toString(),
                            paymentMethod: 'upi',
                            deliveryAddress: params.deliveryAddress as string,
                        }
                    });
                }, 1500);
            } catch (error) {
                console.error('Order update error:', error);
                setLoading(false);
            }
        }, 2500);
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="close" size={24} color="#1F2937" />
                </TouchableOpacity>
                <View style={styles.timerContainer}>
                    <Text style={styles.timerText}>Link expires in </Text>
                    <Text style={styles.timerValue}>{formatTimer(timer)}</Text>
                </View>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.content}>
                    {/* Brand Header */}
                    <View style={styles.brandContainer}>
                        <View style={styles.logoCircle}>
                            <Ionicons name="leaf" size={24} color="#FFFFFF" />
                        </View>
                        <View>
                            <Text style={styles.brandName}>GreenSphere</Text>
                            <Text style={styles.orderNumber}>Order #{orderId?.slice(-6)}</Text>
                        </View>
                    </View>

                    {/* QR Card */}
                    <View style={styles.qrCard}>
                        <View style={styles.qrHeader}>
                            <Text style={styles.qrTitle}>Pay ₹{total.toLocaleString('en-IN')}</Text>
                        </View>
                        
                        <View style={styles.qrWrapper}>
                            <View style={styles.qrScanner}>
                                <Ionicons name="qr-code-outline" size={180} color="#1F2937" />
                                {/* Scanning corners */}
                                <View style={[styles.corner, styles.topLeft]} />
                                <View style={[styles.corner, styles.topRight]} />
                                <View style={[styles.corner, styles.bottomLeft]} />
                                <View style={[styles.corner, styles.bottomRight]} />
                            </View>
                        </View>

                        <Text style={styles.scanInstruction}>Scan this QR using any UPI App</Text>
                        
                        <View style={styles.upiSystemIcons}>
                            <View style={styles.tag}><Text style={styles.tagText}>GPay</Text></View>
                            <View style={styles.tag}><Text style={styles.tagText}>PhonePe</Text></View>
                            <View style={styles.tag}><Text style={styles.tagText}>Paytm</Text></View>
                        </View>
                    </View>

                    {/* Order Details Brief */}
                    <View style={styles.detailsCard}>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Merchant</Text>
                            <Text style={styles.detailValue}>GreenSphere Agriculture</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Transaction ID</Text>
                            <Text style={styles.detailValue}>T240313{Date.now().toString().slice(-6)}</Text>
                        </View>
                    </View>

                    <View style={styles.noticeContainer}>
                        <Ionicons name="shield-checkmark" size={16} color="#10B981" />
                        <Text style={styles.noticeText}>100% Secure Encrypted Payment</Text>
                    </View>

                    <View style={{ height: 40 }} />
                </View>
            </ScrollView>

            {/* Bottom confirm simulation */}
            <View style={styles.footer}>
                {loading ? (
                    <View style={styles.processingRow}>
                        <ActivityIndicator size="small" color="#FFFFFF" />
                        <Text style={styles.processingText}>Verifying Payment...</Text>
                    </View>
                ) : success ? (
                    <View style={styles.processingRow}>
                        <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                        <Text style={styles.processingText}>Payment Confirmed!</Text>
                    </View>
                ) : (
                    <TouchableOpacity
                        style={styles.confirmButton}
                        onPress={handleSimulation}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.confirmButtonText}>I've Paid ₹{total}</Text>
                    </TouchableOpacity>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 12 : 36,
        paddingBottom: 16,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    backButton: {
        padding: 4,
    },
    timerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF2F2',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    timerText: {
        fontSize: 12,
        color: '#991B1B',
    },
    timerValue: {
        fontSize: 12,
        fontWeight: '700',
        color: '#991B1B',
    },
    scrollContent: {
        flexGrow: 1,
    },
    content: {
        padding: 24,
        alignItems: 'center',
    },
    brandContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        marginBottom: 32,
    },
    logoCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#1F2937',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    brandName: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1F2937',
    },
    orderNumber: {
        fontSize: 12,
        color: '#6B7280',
    },
    qrCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 28,
        padding: 24,
        width: '100%',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#F3F4F6',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.05,
        shadowRadius: 20,
        elevation: 5,
        marginBottom: 24,
    },
    qrHeader: {
        marginBottom: 24,
    },
    qrTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1F2937',
    },
    qrWrapper: {
        padding: 20,
        backgroundColor: '#F9FAFB',
        borderRadius: 24,
        marginBottom: 20,
    },
    qrScanner: {
        position: 'relative',
        padding: 10,
    },
    corner: {
        position: 'absolute',
        width: 20,
        height: 20,
        borderColor: '#1F2937',
        borderWidth: 3,
    },
    topLeft: {
        top: 0,
        left: 0,
        borderRightWidth: 0,
        borderBottomWidth: 0,
        borderTopLeftRadius: 8,
    },
    topRight: {
        top: 0,
        right: 0,
        borderLeftWidth: 0,
        borderBottomWidth: 0,
        borderTopRightRadius: 8,
    },
    bottomLeft: {
        bottom: 0,
        left: 0,
        borderRightWidth: 0,
        borderTopWidth: 0,
        borderBottomLeftRadius: 8,
    },
    bottomRight: {
        bottom: 0,
        right: 0,
        borderLeftWidth: 0,
        borderTopWidth: 0,
        borderBottomRightRadius: 8,
    },
    scanInstruction: {
        fontSize: 13,
        color: '#6B7280',
        marginBottom: 20,
    },
    upiSystemIcons: {
        flexDirection: 'row',
        gap: 8,
    },
    tag: {
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
    },
    tagText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#4B5563',
    },
    detailsCard: {
        width: '100%',
        backgroundColor: '#F9FAFB',
        borderRadius: 20,
        padding: 20,
        marginBottom: 24,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    detailLabel: {
        fontSize: 13,
        color: '#6B7280',
    },
    detailValue: {
        fontSize: 13,
        fontWeight: '600',
        color: '#1F2937',
    },
    noticeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    noticeText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#10B981',
    },
    footer: {
        padding: 20,
        paddingBottom: 32,
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    confirmButton: {
        backgroundColor: '#1F2937',
        paddingVertical: 18,
        borderRadius: 16,
        alignItems: 'center',
    },
    confirmButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '800',
    },
    processingRow: {
        backgroundColor: '#10B981',
        paddingVertical: 18,
        borderRadius: 16,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    processingText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '800',
    },
});
