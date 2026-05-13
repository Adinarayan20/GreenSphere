// app/checkout/address.tsx
// Delivery address input screen

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import i18n from '../../i18n';
import { getUserData, updateUserProfile } from '../../lib/firebaseHelpers';

export default function DeliveryAddress() {
    const router = useRouter();
    const params = useLocalSearchParams();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        pincode: '',
    });

    // Load saved address from user profile
    useEffect(() => {
        loadUserAddress();
    }, []);

    const loadUserAddress = async () => {
        try {
            const userData = await getUserData();
            if (userData) {
                setFormData({
                    name: userData.displayName || '',
                    phone: userData.phone || '',
                    address: userData.address || '',
                    city: userData.city || '',
                    state: userData.state || '',
                    pincode: userData.pincode || '',
                });
            }
        } catch (error) {
            console.error('Error loading address:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleContinue = async () => {
        // Validate fields
        if (!formData.name.trim()) {
            Alert.alert(i18n.t('error'), i18n.t('enter_name'));
            return;
        }
        if (!formData.phone.trim() || formData.phone.length < 10) {
            Alert.alert(i18n.t('error'), i18n.t('enter_valid_phone'));
            return;
        }
        if (!formData.address.trim()) {
            Alert.alert(i18n.t('error'), i18n.t('enter_address'));
            return;
        }
        if (!formData.city.trim()) {
            Alert.alert(i18n.t('error'), i18n.t('enter_city'));
            return;
        }
        if (!formData.state.trim()) {
            Alert.alert(i18n.t('error'), i18n.t('enter_state'));
            return;
        }
        if (!formData.pincode.trim() || formData.pincode.length !== 6) {
            Alert.alert(i18n.t('error'), i18n.t('enter_valid_pincode'));
            return;
        }

        setSaving(true);

        try {
            // Save address to user profile
            await updateUserProfile({
                displayName: formData.name,
                phone: formData.phone,
                address: formData.address,
                city: formData.city,
                state: formData.state,
                pincode: formData.pincode,
            });

            // Navigate to payment method selection with address
            router.push({
                pathname: '/payment/select-method',
                params: {
                    ...params,
                    deliveryAddress: JSON.stringify(formData),
                },
            });
        } catch (error) {
            console.error('Error saving address:', error);
            Alert.alert(i18n.t('error'), i18n.t('error_save_failed'));
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#3BB143" />
                    <Text style={styles.loadingText}>{i18n.t('loading')}...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1F2937" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{i18n.t('delivery_address')}</Text>
                    <View style={{ width: 40 }} />
                </View>

                {/* Form */}
                <View style={styles.form}>
                    <Text style={styles.sectionTitle}>{i18n.t('contact_details')}</Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>{i18n.t('full_name')} *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder={i18n.t('enter_full_name')}
                            value={formData.name}
                            onChangeText={(text) => setFormData({ ...formData, name: text })}
                            placeholderTextColor="#9CA3AF"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>{i18n.t('phone_number')} *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder={i18n.t('enter_phone_number')}
                            value={formData.phone}
                            onChangeText={(text) => setFormData({ ...formData, phone: text.replace(/[^0-9]/g, '') })}
                            keyboardType="phone-pad"
                            maxLength={10}
                            placeholderTextColor="#9CA3AF"
                        />
                    </View>

                    <Text style={[styles.sectionTitle, { marginTop: 24 }]}>{i18n.t('address_details')}</Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>{i18n.t('address')} *</Text>
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder={i18n.t('enter_full_address')}
                            value={formData.address}
                            onChangeText={(text) => setFormData({ ...formData, address: text })}
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                            placeholderTextColor="#9CA3AF"
                        />
                    </View>

                    <View style={styles.row}>
                        <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                            <Text style={styles.label}>{i18n.t('city')} *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder={i18n.t('enter_city')}
                                value={formData.city}
                                onChangeText={(text) => setFormData({ ...formData, city: text })}
                                placeholderTextColor="#9CA3AF"
                            />
                        </View>

                        <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                            <Text style={styles.label}>{i18n.t('state')} *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder={i18n.t('enter_state')}
                                value={formData.state}
                                onChangeText={(text) => setFormData({ ...formData, state: text })}
                                placeholderTextColor="#9CA3AF"
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>{i18n.t('pincode')} *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder={i18n.t('enter_pincode')}
                            value={formData.pincode}
                            onChangeText={(text) => setFormData({ ...formData, pincode: text.replace(/[^0-9]/g, '') })}
                            keyboardType="number-pad"
                            maxLength={6}
                            placeholderTextColor="#9CA3AF"
                        />
                    </View>

                    <View style={styles.infoBox}>
                        <Ionicons name="information-circle-outline" size={20} color="#3B82F6" />
                        <Text style={styles.infoText}>{i18n.t('address_save_info')}</Text>
                    </View>
                </View>
            </ScrollView>

            {/* Continue Button */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.continueButton}
                    onPress={handleContinue}
                    disabled={saving}
                    activeOpacity={0.85}
                >
                    {saving ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <>
                            <Text style={styles.continueButtonText}>{i18n.t('continue_to_payment')}</Text>
                            <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
                        </>
                    )}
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: '#6B7280',
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 100,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 24,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    backButton: {
        padding: 8,
        marginLeft: -8,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1F2937',
    },
    form: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
    },
    sectionTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1F2937',
        marginBottom: 16,
        paddingTop: 4,
    },
    inputGroup: {
        marginBottom: 18,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 10,
        padding: 14,
        fontSize: 15,
        color: '#1F2937',
    },
    textArea: {
        minHeight: 80,
        paddingTop: 14,
    },
    row: {
        flexDirection: 'row',
        marginHorizontal: -8,
    },
    infoBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#EFF6FF',
        padding: 12,
        borderRadius: 10,
        marginTop: 8,
    },
    infoText: {
        flex: 1,
        marginLeft: 10,
        fontSize: 12,
        color: '#1E40AF',
        lineHeight: 16,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#E5E7EB',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    continueButton: {
        backgroundColor: '#3BB143',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 18,
        borderRadius: 12,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
    },
    continueButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
        marginRight: 8,
    },
});
