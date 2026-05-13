// app/payment/failed.tsx
// Payment failure screen

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import i18n from '../../i18n';

export default function PaymentFailed() {
    const router = useRouter();

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <View style={styles.iconContainer}>
                    <Ionicons name="close-circle" size={100} color="#EF4444" />
                </View>

                <Text style={styles.title}>{i18n.t('payment_failed')}</Text>
                <Text style={styles.message}>{i18n.t('payment_failed_message')}</Text>

                <TouchableOpacity
                    style={styles.button}
                    onPress={() => router.back()}
                    activeOpacity={0.85}
                >
                    <Text style={styles.buttonText}>{i18n.t('try_again')}</Text>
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
        marginBottom: 48,
        lineHeight: 24,
        maxWidth: 320,
    },
    button: {
        backgroundColor: '#EF4444',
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
        borderColor: '#6B7280',
    },
    secondaryButtonText: {
        color: '#6B7280',
        fontSize: 16,
        fontWeight: '700',
        textAlign: 'center',
    },
});
