// app/orders.tsx
// Order history screen

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    SafeAreaView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import i18n from '../i18n';
import type { Order } from '../lib/paymentService';
import { getUserOrders } from '../lib/paymentService';

export default function OrdersScreen() {
    const router = useRouter();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadOrders();
    }, []);

    const loadOrders = async () => {
        try {
            setLoading(true);
            const userOrders = await getUserOrders();
            setOrders(userOrders);
        } catch (error) {
            console.error('Error loading orders:', error);
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadOrders();
        setRefreshing(false);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'paid':
                return '#10B981';
            case 'pending':
                return '#F59E0B';
            case 'failed':
                return '#EF4444';
            case 'cancelled':
                return '#6B7280';
            default:
                return '#6B7280';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'paid':
                return 'checkmark-circle';
            case 'pending':
                return 'time';
            case 'failed':
                return 'close-circle';
            case 'cancelled':
                return 'ban';
            default:
                return 'help-circle';
        }
    };

    const formatDate = (timestamp: any) => {
        if (!timestamp) return '';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    const getRentalInfo = (order: Order) => {
        const rentals = order.items.filter(it => it.mode === 'rent');
        if (rentals.length === 0) return null;

        const orderDate = order.createdAt.toDate ? order.createdAt.toDate() : new Date(order.createdAt as any);
        const now = new Date();

        let totalFine = 0;
        const details = rentals.map(it => {
            const returnDate = new Date(orderDate);
            returnDate.setDate(returnDate.getDate() + (it.rentalDuration || 1));
            
            let fine = 0;
            const isLate = now > returnDate;
            if (isLate) {
                const diffTime = Math.abs(now.getTime() - returnDate.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                fine = diffDays * (it.lateFinePerDay || 0);
                totalFine += fine;
            }

            return {
                id: it.id,
                name: it.name,
                returnDate: returnDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
                isLate,
                fine
            };
        });

        return { details, totalFine };
    };

    const renderOrderItem = ({ item }: { item: Order }) => {
        const rentalInfo = getRentalInfo(item);
        const itemStatus = item.status === 'paid' ? 'Active' : i18n.t(`status_${item.status}`);

        return (
            <TouchableOpacity
                style={styles.orderCard}
                activeOpacity={0.8}
                onPress={() => {
                    // Future: Navigate to Order Detail
                }}
            >
                <View style={styles.cardHeader}>
                    <View style={styles.orderMainInfo}>
                        <Text style={styles.orderIdLabel}>Order ID</Text>
                        <Text style={styles.orderIdValue}>#{item.id?.slice(-8).toUpperCase()}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '15' }]}>
                        <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
                        <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                            {itemStatus}
                        </Text>
                    </View>
                </View>

                <View style={styles.cardBody}>
                    <View style={styles.productBrief}>
                        <View style={styles.iconBox}>
                            <Ionicons name={rentalInfo ? "calendar" : "cart"} size={24} color="#1F2937" />
                        </View>
                        <View style={styles.productText}>
                            <Text style={styles.productName}>
                                {item.items.length} {item.items.length === 1 ? 'Product' : 'Products'} ordered
                            </Text>
                            <Text style={styles.orderDateText}>Placed on {formatDate(item.createdAt)}</Text>
                        </View>
                    </View>

                    <View style={styles.amountBox}>
                        <Text style={styles.amountLabel}>Total Paid</Text>
                        <Text style={styles.amountValue}>₹{item.total.toLocaleString('en-IN')}</Text>
                    </View>
                </View>

                {rentalInfo && (
                    <View style={styles.rentalSheet}>
                        <View style={styles.rentalHeader}>
                            <Text style={styles.rentalTitle}>Rental Status</Text>
                            {rentalInfo.totalFine > 0 && (
                                <View style={styles.fineBadge}>
                                    <Text style={styles.fineBadgeText}>Total Fine: ₹{rentalInfo.totalFine}</Text>
                                </View>
                            )}
                        </View>
                        {rentalInfo.details.map((rd, idx) => (
                            <View key={`${rd.id}-${idx}`} style={styles.rdItem}>
                                <Text style={styles.rdName} numberOfLines={1}>{rd.name}</Text>
                                <View style={{ alignItems: 'flex-end' }}>
                                    <View style={styles.rdReturnBox}>
                                        <Text style={styles.rdLabel}>Return By:</Text>
                                        <Text style={[styles.rdValue, rd.isLate && { color: '#EF4444' }]}>{rd.returnDate}</Text>
                                    </View>
                                    {rd.isLate && (
                                        <Text style={styles.rdFineText}>LATE FEE: ₹{rd.fine}</Text>
                                    )}
                                </View>
                            </View>
                        ))}
                    </View>
                )}

                <View style={styles.cardFooter}>
                    <TouchableOpacity style={styles.reorderButton} activeOpacity={0.7}>
                        <Ionicons name="refresh-outline" size={16} color="#059669" />
                        <Text style={styles.reorderText}>Reorder</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.trackButton} activeOpacity={0.7}>
                        <Text style={styles.trackText}>Track Order</Text>
                        <Ionicons name="chevron-forward" size={16} color="#6B7280" />
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
        );
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <StatusBar barStyle="dark-content" />
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1F2937" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>My Orders</Text>
                    <View style={{ width: 40 }} />
                </View>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="#1F2937" />
                    <Text style={styles.loadingText}>Fetching your orders...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#1F2937" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My Orders</Text>
                <View style={{ width: 40 }} />
            </View>

            {orders.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <View style={styles.emptyIconCircle}>
                        <Ionicons name="receipt-outline" size={48} color="#9CA3AF" />
                    </View>
                    <Text style={styles.emptyTitle}>No Orders Yet</Text>
                    <Text style={styles.emptyText}>Looks like you haven't made your choice yet. Explore our fresh collection!</Text>
                    <TouchableOpacity
                        style={styles.shopButton}
                        onPress={() => router.replace('/tabs/home')}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.shopButtonText}>Start Shopping</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <FlatList
                    data={orders}
                    renderItem={renderOrderItem}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor="#1F2937"
                        />
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F3F4F6',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1F2937',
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
        fontWeight: '600',
    },
    listContent: {
        padding: 16,
        paddingBottom: 40,
    },
    orderCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        marginBottom: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#FAFAFA',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    orderMainInfo: {
        flex: 1,
    },
    orderIdLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: '#9CA3AF',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 2,
    },
    orderIdValue: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1F2937',
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 6,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '800',
        textTransform: 'capitalize',
    },
    cardBody: {
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    productBrief: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    productText: {
        flex: 1,
    },
    productName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1F2937',
        marginBottom: 4,
    },
    orderDateText: {
        fontSize: 12,
        color: '#6B7280',
        fontWeight: '500',
    },
    amountBox: {
        alignItems: 'flex-end',
    },
    amountLabel: {
        fontSize: 10,
        color: '#9CA3AF',
        fontWeight: '700',
        marginBottom: 2,
    },
    amountValue: {
        fontSize: 16,
        fontWeight: '800',
        color: '#10B981',
    },
    cardFooter: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        paddingHorizontal: 10,
        paddingVertical: 12,
    },
    reorderButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
    },
    reorderText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#059669',
        marginLeft: 6,
    },
    trackButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 'auto',
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    trackText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#6B7280',
        marginRight: 4,
    },
    rentalSheet: {
        backgroundColor: '#FCFBFA',
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        borderStyle: 'dashed',
    },
    rentalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    rentalTitle: {
        fontSize: 13,
        fontWeight: '900',
        color: '#9A3412',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    fineBadge: {
        backgroundColor: '#FEE2E2',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    fineBadgeText: {
        fontSize: 11,
        fontWeight: '800',
        color: '#B91C1C',
    },
    rdItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    rdName: {
        fontSize: 13,
        fontWeight: '700',
        color: '#4B5563',
        flex: 1,
        marginRight: 10,
    },
    rdReturnBox: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    rdLabel: {
        fontSize: 11,
        color: '#9CA3AF',
        marginRight: 6,
        fontWeight: '600',
    },
    rdValue: {
        fontSize: 13,
        fontWeight: '800',
        color: '#1F2937',
    },
    rdFineText: {
        fontSize: 10,
        fontWeight: '900',
        color: '#EF4444',
        marginTop: 2,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
        backgroundColor: '#FFFFFF',
    },
    emptyIconCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#F9FAFB',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    emptyTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: '#1F2937',
        marginBottom: 12,
    },
    emptyText: {
        fontSize: 15,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 32,
        lineHeight: 22,
    },
    shopButton: {
        backgroundColor: '#1F2937',
        paddingVertical: 16,
        paddingHorizontal: 40,
        borderRadius: 20,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    shopButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '800',
    },
});
