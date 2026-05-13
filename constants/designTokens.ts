// constants/designTokens.ts
// Centralized design system tokens for consistent UI/UX

export const COLORS = {
    // Primary colors
    primary: '#3BB143',
    primaryDark: '#0E6B3E',
    primaryLight: '#F0FDF4',

    // Background colors
    background: '#F8FAFB',
    card: '#FFFFFF',

    // Text colors
    textPrimary: '#1F2937',
    textSecondary: '#6B7280',
    textLight: '#9CA3AF',
    textDisabled: '#D1D5DB',

    // Border colors
    border: '#E5E7EB',
    borderLight: '#F3F4F6',

    // Status colors
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',

    // Additional colors
    white: '#FFFFFF',
    black: '#000000',
};

export const SPACING = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    '2xl': 24,
    '3xl': 32,
    '4xl': 40,
    '5xl': 48,
    '6xl': 64,
};

export const TYPOGRAPHY = {
    // Font sizes
    size: {
        xs: 11,
        sm: 12,
        md: 14,
        lg: 16,
        xl: 18,
        '2xl': 20,
        '3xl': 24,
        '4xl': 28,
        '5xl': 32,
    },

    // Font weights
    weight: {
        regular: '400' as const,
        medium: '500' as const,
        semibold: '600' as const,
        bold: '700' as const,
        extrabold: '800' as const,
    },

    // Line heights
    lineHeight: {
        tight: 1.2,
        normal: 1.5,
        relaxed: 1.75,
    },
};

export const RADIUS = {
    sm: 8,
    md: 10,
    lg: 12,
    xl: 16,
    '2xl': 20,
    full: 999,
};

export const SHADOWS = {
    sm: {
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 2,
    },
    md: {
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
    },
    lg: {
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
    },
};

// Common component styles
export const COMMON_STYLES = {
    // Standard header
    header: {
        backgroundColor: COLORS.white,
        paddingVertical: SPACING.lg,
        paddingHorizontal: SPACING.lg,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },

    // Standard card
    card: {
        backgroundColor: COLORS.card,
        borderRadius: RADIUS.lg,
        padding: SPACING.lg,
        ...SHADOWS.sm,
    },

    // Primary button
    primaryButton: {
        backgroundColor: COLORS.primary,
        paddingVertical: SPACING.lg,
        paddingHorizontal: SPACING.xl,
        borderRadius: RADIUS.lg,
        ...SHADOWS.md,
    },

    primaryButtonText: {
        color: COLORS.white,
        fontSize: TYPOGRAPHY.size.lg,
        fontWeight: TYPOGRAPHY.weight.bold,
        textAlign: 'center' as const,
    },

    // Secondary button
    secondaryButton: {
        backgroundColor: COLORS.primaryLight,
        paddingVertical: SPACING.lg,
        paddingHorizontal: SPACING.xl,
        borderRadius: RADIUS.lg,
        borderWidth: 2,
        borderColor: COLORS.primary,
    },

    secondaryButtonText: {
        color: COLORS.primary,
        fontSize: TYPOGRAPHY.size.lg,
        fontWeight: TYPOGRAPHY.weight.bold,
        textAlign: 'center' as const,
    },

    // Input field
    input: {
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.md,
        padding: 14,
        fontSize: TYPOGRAPHY.size.md,
        color: COLORS.textPrimary,
    },

    // Section title
    sectionTitle: {
        fontSize: TYPOGRAPHY.size.xl,
        fontWeight: TYPOGRAPHY.weight.bold,
        color: COLORS.textPrimary,
        marginBottom: SPACING.lg,
    },
};
