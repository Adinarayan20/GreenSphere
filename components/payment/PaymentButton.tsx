// components/payment/PaymentButton.tsx
// Reusable payment button component

import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import i18n from '../../i18n';

interface PaymentButtonProps {
    onPress: () => Promise<void>;
    amount: number;
    disabled?: boolean;
    label?: string;
}

export default function PaymentButton({
    onPress,
    amount,
    disabled = false,
    label,
}: PaymentButtonProps) {
    const [loading, setLoading] = useState(false);

    const handlePress = async () => {
        setLoading(true);
        try {
            await onPress();
        } finally {
            setLoading(false);
        }
    };

    return (
        <TouchableOpacity
            style={[styles.button, disabled && styles.buttonDisabled]}
            onPress={handlePress}
            disabled={disabled || loading}
            activeOpacity={0.85}
        >
            {loading ? (
                <ActivityIndicator color="#FFFFFF" />
            ) : (
                <View style={styles.buttonContent}>
                    <Ionicons name="card-outline" size={20} color="#FFFFFF" />
                    <Text style={styles.buttonText}>
                        {label || i18n.t('proceed_to_payment')}
                    </Text>
                    <Text style={styles.amountText}>₹{amount.toFixed(2)}</Text>
                </View>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        backgroundColor: '#3BB143',
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 12,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
    },
    buttonDisabled: {
        backgroundColor: '#A0A0A0',
        elevation: 0,
    },
    buttonContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
        flex: 1,
        textAlign: 'center',
    },
    amountText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '800',
    },
});
