// app/payment/card-demo.tsx
// Demo Card payment screen

import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import i18n from '../../i18n';
import { updateOrderStatus } from '../../lib/paymentService';

const STORAGE_KEY = '@myapp_cart';

export default function CardDemo() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    
    const [cardNumber, setCardNumber] = useState('');
    const [expiry, setExpiry] = useState('');
    const [cvv, setCvv] = useState('');
    const [name, setName] = useState('');
    const [focused, setFocused] = useState<'number' | 'name' | 'expiry' | 'cvv' | null>(null);

    const cartItems = params.items ? JSON.parse(params.items as string) : [];
    const total = params.total ? parseFloat(params.total as string) : 0;
    const orderId = params.orderId as string;

    const formatCardNumber = (text: string) => {
        const cleaned = text.replace(/\D/g, '');
        const matches = cleaned.match(/\d{1,4}/g);
        if (matches) {
            setCardNumber(matches.join(' ').substring(0, 19));
        } else {
            setCardNumber('');
        }
    };

    const formatExpiry = (text: string) => {
        const cleaned = text.replace(/\D/g, '');
        if (cleaned.length <= 2) {
            setExpiry(cleaned);
        } else {
            setExpiry(cleaned.substring(0, 2) + '/' + cleaned.substring(2, 4));
        }
    };

    const handleSimulation = async () => {
        if (!cardNumber || !expiry || !cvv || !name) return;

        setLoading(true);
        setTimeout(async () => {
            try {
                await updateOrderStatus(orderId, 'paid', {
                    razorpayPaymentId: 'CARD_DEMO_' + Date.now(),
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
                            paymentMethod: 'card',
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
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1F2937" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Card Payment</Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    {/* Visual Card Representation */}
                    <View style={styles.cardWrapper}>
                        <View style={styles.cardPreview}>
                            <View style={styles.cardTop}>
                                <View style={styles.chip} />
                                <Text style={styles.bankName}>GREENSPHERE PREMIUM</Text>
                            </View>
                            
                            <Text style={[styles.previewNumber, focused === 'number' && styles.focusedText]}>
                                {cardNumber || '•••• •••• •••• ••••'}
                            </Text>

                            <View style={styles.cardBottom}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.cardLabel}>CARD HOLDER</Text>
                                    <Text style={[styles.previewName, focused === 'name' && styles.focusedText]}>
                                        {name.toUpperCase() || 'YOUR NAME'}
                                    </Text>
                                </View>
                                <View style={{ marginRight: 24 }}>
                                    <Text style={styles.cardLabel}>EXPIRES</Text>
                                    <Text style={[styles.previewExpiry, focused === 'expiry' && styles.focusedText]}>
                                        {expiry || 'MM/YY'}
                                    </Text>
                                </View>
                                <Ionicons name="card" size={32} color="rgba(255,255,255,0.4)" />
                            </View>
                        </View>
                        <View style={styles.cardShadow} />
                    </View>

                    <View style={styles.form}>
                        <View style={[styles.inputGroup, focused === 'name' && styles.inputGroupFocused]}>
                            <Text style={styles.label}>Cardholder Name</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. Adina"
                                placeholderTextColor="#9CA3AF"
                                value={name}
                                onChangeText={setName}
                                onFocus={() => setFocused('name')}
                                onBlur={() => setFocused(null)}
                                autoCapitalize="words"
                            />
                        </View>

                        <View style={[styles.inputGroup, focused === 'number' && styles.inputGroupFocused]}>
                            <Text style={styles.label}>Card Number</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="0000 0000 0000 0000"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="numeric"
                                value={cardNumber}
                                onChangeText={formatCardNumber}
                                onFocus={() => setFocused('number')}
                                onBlur={() => setFocused(null)}
                                maxLength={19}
                            />
                        </View>

                        <View style={styles.row}>
                            <View style={[styles.inputGroup, { flex: 1, marginRight: 16 }, focused === 'expiry' && styles.inputGroupFocused]}>
                                <Text style={styles.label}>Expiry Date</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="MM/YY"
                                    placeholderTextColor="#9CA3AF"
                                    keyboardType="numeric"
                                    value={expiry}
                                    onChangeText={formatExpiry}
                                    onFocus={() => setFocused('expiry')}
                                    onBlur={() => setFocused(null)}
                                    maxLength={5}
                                />
                            </View>
                            <View style={[styles.inputGroup, { flex: 1 }, focused === 'cvv' && styles.inputGroupFocused]}>
                                <Text style={styles.label}>CVV</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="•••"
                                    placeholderTextColor="#9CA3AF"
                                    keyboardType="numeric"
                                    secureTextEntry
                                    value={cvv}
                                    onChangeText={setCvv}
                                    onFocus={() => setFocused('cvv')}
                                    onBlur={() => setFocused(null)}
                                    maxLength={3}
                                />
                            </View>
                        </View>
                    </View>

                    <View style={styles.secureFooter}>
                        <Ionicons name="lock-closed" size={16} color="#6B7280" />
                        <Text style={styles.secureText}>PCI-DSS Certified Secure Connection</Text>
                    </View>
                </ScrollView>

                <View style={styles.footer}>
                    {loading ? (
                        <View style={styles.payButtonLoading}>
                            <ActivityIndicator size="small" color="#FFFFFF" />
                            <Text style={styles.payButtonText}>Verifying Card...</Text>
                        </View>
                    ) : success ? (
                        <View style={[styles.payButtonLoading, { backgroundColor: '#10B981' }]}>
                            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                            <Text style={styles.payButtonText}>Success!</Text>
                        </View>
                    ) : (
                        <TouchableOpacity
                            style={[styles.payButton, (!cardNumber || !expiry || !cvv || !name) && styles.payButtonDisabled]}
                            onPress={handleSimulation}
                            activeOpacity={0.8}
                            disabled={!cardNumber || !expiry || !cvv || !name}
                        >
                            <Text style={styles.payButtonText}>Pay ₹{total.toLocaleString('en-IN')}</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </KeyboardAvoidingView>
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
        paddingVertical: 12,
        backgroundColor: '#FFFFFF',
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1F2937',
    },
    content: {
        padding: 24,
    },
    cardWrapper: {
        marginBottom: 40,
        alignItems: 'center',
    },
    cardPreview: {
        width: '100%',
        aspectRatio: 1.58,
        backgroundColor: '#1F2937',
        borderRadius: 24,
        padding: 24,
        justifyContent: 'space-between',
        zIndex: 1,
    },
    cardShadow: {
        position: 'absolute',
        bottom: -15,
        width: '90%',
        height: 40,
        backgroundColor: '#1F2937',
        borderRadius: 24,
        opacity: 0.15,
        transform: [{ scaleX: 0.95 }],
        zIndex: 0,
    },
    cardTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    chip: {
        width: 45,
        height: 35,
        backgroundColor: '#D1D5DB',
        borderRadius: 6,
        opacity: 0.8,
    },
    bankName: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1.5,
        opacity: 0.6,
    },
    previewNumber: {
        color: '#FFFFFF',
        fontSize: 22,
        fontWeight: '700',
        letterSpacing: 3,
        textAlign: 'center',
    },
    cardBottom: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
    },
    cardLabel: {
        color: '#FFFFFF',
        fontSize: 9,
        fontWeight: '600',
        opacity: 0.5,
        marginBottom: 6,
    },
    previewName: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 1,
    },
    previewExpiry: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },
    focusedText: {
        color: '#3BB143',
    },
    form: {
        width: '100%',
    },
    inputGroup: {
        backgroundColor: '#F9FAFB',
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginBottom: 20,
    },
    inputGroupFocused: {
        borderColor: '#1F2937',
        backgroundColor: '#FFFFFF',
    },
    label: {
        fontSize: 11,
        fontWeight: '700',
        color: '#9CA3AF',
        textTransform: 'uppercase',
        marginBottom: 4,
    },
    input: {
        fontSize: 16,
        color: '#1F2937',
        fontWeight: '600',
        padding: 0,
    },
    row: {
        flexDirection: 'row',
    },
    secureFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 10,
    },
    secureText: {
        fontSize: 12,
        color: '#6B7280',
        fontWeight: '500',
    },
    footer: {
        padding: 24,
        paddingBottom: 36,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        backgroundColor: '#FFFFFF',
    },
    payButton: {
        backgroundColor: '#1F2937',
        paddingVertical: 18,
        borderRadius: 16,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 6,
    },
    payButtonDisabled: {
        backgroundColor: '#E5E7EB',
        elevation: 0,
    },
    payButtonLoading: {
        backgroundColor: '#1F2937',
        paddingVertical: 18,
        borderRadius: 16,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    payButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '800',
    },
});
