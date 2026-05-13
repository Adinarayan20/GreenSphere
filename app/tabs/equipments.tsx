import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation, useRouter } from "expo-router";
import * as Haptics from 'expo-haptics';
import { LinearGradient } from "expo-linear-gradient";
import { collection, getDocs } from "firebase/firestore";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    Dimensions,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    Image
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "../../lib/firebase";
import { emitCartChange, onCartChange } from "../../lib/cartEvents";

import EquipmentCard from "../../components/equipment/equipmentcard";
import EquipmentDetail from "../../components/equipment/equipmentdetail";

const { width } = Dimensions.get("window");
const SORT_OPTIONS = ["name", "price_asc", "price_desc"];
const STORAGE_KEY = "@myapp_cart";

const EquipmentScreen = ({ navigation }: any) => {
    const [equipmentData, setEquipmentData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [search, setSearch] = useState("");
    const [selectedItem, setSelectedItem] = useState<any>(null);

    const [selectedCategory, setSelectedCategory] = useState<any>(null);
    const [onlyAvailable, setOnlyAvailable] = useState(false);
    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");
    const [sortBy, setSortBy] = useState(SORT_OPTIONS[0]);

    const [cart, setCart] = useState<any[]>([]);
    const scrollY = useRef(new Animated.Value(0)).current;
    const router = useRouter();

    const fetchData = async (isRefresh = false) => {
        if (!isRefresh) setLoading(true);
        try {
            const snap = await getDocs(collection(db, "agricultureEquipment"));
            const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            setEquipmentData(items);
        } catch (err) {
            console.error("Firestore read error:", err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchData(true);
    }, []);

    const loadCart = useCallback(async () => {
        try {
            const raw = await AsyncStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            setCart(parsed);
        } catch (e) {
            setCart([]);
        }
    }, []);

    useEffect(() => {
        loadCart();
        const unsub = onCartChange(loadCart);
        return () => { unsub(); };
    }, [loadCart]);

    const cartCount = cart.reduce((s, it) => s + (it.quantity || 0), 0);
    const CartCountBadge = () => cartCount > 0 ? (
        <View style={styles.notifDot}>
            <Text style={{ fontSize: 8, color: '#fff', fontWeight: '900' }}>{cartCount > 9 ? '9+' : cartCount}</Text>
        </View>
    ) : null;

    const writeCart = async (nextCart: any[]) => {
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextCart));
            setCart(nextCart);
            emitCartChange();
        } catch (e) {
            console.warn("writeCart error", e);
        }
    };

    const addToCartPayload = (item: any, mode: "buy" | "rent" = "buy", days: number = 1) => {
        const salePrice = typeof item.price === "number" ? item.price : parseFloat(item.price) || 0;
        const rentPrice =
            typeof item.rental_price_daily === "number"
                ? item.rental_price_daily
                : parseFloat(item.rental_price_daily || item.rentalPrice || item.rent || "") || 0;

        return {
            id: item.id,
            name: item.name || item.title,
            image: item.image_url || item.imageUrl || item.cloudinary_id || item.public_id || null,
            quantity: 1,
            selectedMode: mode,
            rentalDuration: mode === "rent" ? days : undefined,
            lateFinePerDay: mode === "rent" ? Math.round(rentPrice * 1.5) : undefined,
            selectedPrice: mode === "buy" ? salePrice : (rentPrice * days),
            raw: item,
        };
    };

    const mergeIntoCart = async (payload: any) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        const next = [...cart];
        const idx = next.findIndex(
            (c) => String(c.id) === String(payload.id) && c.selectedMode === payload.selectedMode
        );
        if (idx >= 0) {
            next[idx] = { ...next[idx], quantity: (next[idx].quantity || 1) + (payload.quantity || 1) };
        } else {
            next.push(payload);
        }
        await writeCart(next);
    };

    const removeItemById = async (itemId: any) => {
        const next = cart.filter((c) => String(c.id) !== String(itemId));
        await writeCart(next);
    };

    const incrementItemById = async (itemId: any) => {
        const idx = cart.findIndex((c) => String(c.id) === String(itemId));
        if (idx < 0) return;
        const next = [...cart];
        next[idx] = { ...next[idx], quantity: (next[idx].quantity || 1) + 1 };
        await writeCart(next);
    };

    const categories = useMemo(() => {
        const set = new Set<string>();
        equipmentData.forEach((it: any) => {
            const cat = it.category || it.environment_type || it.type || null;
            if (cat) set.add(cat);
        });
        return Array.from(set);
    }, [equipmentData]);

    const filtered = useMemo(() => {
        const s = search.trim().toLowerCase();
        const min = parseFloat(minPrice) || null;
        const max = parseFloat(maxPrice) || null;

        let list = equipmentData.filter((item: any) => {
            const nameMatch =
                (item.name || "").toString().toLowerCase().includes(s) ||
                (item.title || "").toString().toLowerCase().includes(s);

            if (!nameMatch) return false;

            if (selectedCategory) {
                const cat = (item.category || item.environment_type || item.type || "").toString();
                if (cat !== selectedCategory) return false;
            }

            if (onlyAvailable) {
                if (item.is_available !== undefined) {
                    if (!item.is_available) return false;
                }
            }

            const priceVal = typeof item.price === "number" ? item.price : (parseFloat(item.price) || null);
            if (min !== null && priceVal !== null && priceVal < min) return false;
            if (max !== null && priceVal !== null && priceVal > max) return false;

            return true;
        });

        if (sortBy === "name") {
            list.sort((a: any, b: any) => {
                const an = (a.name || a.title || "").toString().toLowerCase();
                const bn = (b.name || b.title || "").toString().toLowerCase();
                return an.localeCompare(bn);
            });
        } else if (sortBy === "price_asc") {
            list.sort((a: any, b: any) => {
                const pa = typeof a.price === "number" ? a.price : parseFloat(a.price) || 0;
                const pb = typeof b.price === "number" ? b.price : parseFloat(b.price) || 0;
                return pa - pb;
            });
        } else if (sortBy === "price_desc") {
            list.sort((a: any, b: any) => {
                const pa = typeof a.price === "number" ? a.price : parseFloat(a.price) || 0;
                const pb = typeof b.price === "number" ? b.price : parseFloat(b.price) || 0;
                return pb - pa;
            });
        }

        return list;
    }, [equipmentData, search, selectedCategory, onlyAvailable, minPrice, maxPrice, sortBy]);

    if (selectedItem) {
        return (
            <SafeAreaView style={styles.safe}>
                <StatusBar barStyle="light-content" translucent />
                <EquipmentDetail
                    route={{ params: { id: selectedItem.id, item: selectedItem } }}
                    navigation={{ goBack: () => setSelectedItem(null) }}
                    onAddToCart={() => { mergeIntoCart(addToCartPayload(selectedItem, "buy")); }}
                    onRent={(days: number) => { mergeIntoCart(addToCartPayload(selectedItem, "rent", days)); }}
                />
            </SafeAreaView>
        );
    }

    const cycleSort = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const idx = SORT_OPTIONS.indexOf(sortBy);
        const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length];
        setSortBy(next);
    };

    return (
        <SafeAreaView style={styles.safe}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />

            {/* ═══ FIXED WHITE HEADER (CROP STYLE) ═══ */}
            <View style={styles.header}>
                <View>
                    <View style={styles.locationRow}>
                        <Ionicons name="location-sharp" size={13} color="#3BB143" />
                        <Text style={styles.locationText}>India • Machine Hub</Text>
                        <Ionicons name="chevron-down" size={11} color="#999" style={{ marginLeft: 2 }} />
                    </View>
                    <Text style={styles.brandName}>GreenSphere 🚜</Text>
                </View>
                <View style={styles.headerRight}>
                    <TouchableOpacity style={styles.hdrBtn} onPress={() => router.push('/profile')}>
                        <Ionicons name="person-outline" size={22} color="#1C1C1C" />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.hdrBtn, { marginLeft: 10 }]}
                        onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            router.push('/cart');
                        }}
                    >
                        <Ionicons name="cart-outline" size={22} color="#1C1C1C" />
                        <CartCountBadge />
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.searchRow}>
                <View style={styles.searchBox}>
                    <Ionicons name="search" size={20} color="#94A3B8" style={{ marginRight: 10 }} />
                    <TextInput
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Find a harvester, tractor..."
                        placeholderTextColor="#94A3B8"
                        style={styles.searchInp}
                    />
                </View>
                <TouchableOpacity style={styles.filterFab} onPress={cycleSort}>
                    <Ionicons name="options" size={20} color="#FFF" />
                </TouchableOpacity>
            </View>

            <View style={{ height: 60 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
                    <TouchableOpacity
                        activeOpacity={0.8}
                        style={[styles.catChip, selectedCategory === null && styles.catChipActive]}
                        onPress={() => setSelectedCategory(null)}
                    >
                        <Text style={[styles.catText, selectedCategory === null && styles.catTextActive]}>All Tools</Text>
                    </TouchableOpacity>
                    {categories.map((cat) => (
                        <TouchableOpacity
                            key={cat}
                            activeOpacity={0.8}
                            style={[styles.catChip, selectedCategory === cat && styles.catChipActive]}
                            onPress={() => setSelectedCategory(cat)}
                        >
                            <Text style={[styles.catText, selectedCategory === cat && styles.catTextActive]}>{cat}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <ScrollView
                contentContainerStyle={styles.mainScroll}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#059669" />}
            >
                {loading && !refreshing ? (
                    <View style={styles.loaderBox}>
                        <ActivityIndicator color="#059669" />
                        <Text style={styles.loaderTxt}>Accessing Inventory...</Text>
                    </View>
                ) : (
                    <>
                        {/* FEATURED BANNER */}
                        <LinearGradient colors={["#064E3B", "#059669"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.promoCard}>
                            <View style={styles.promoLeft}>
                                <View style={styles.verifiedTag}>
                                    <Ionicons name="checkmark-circle" size={10} color="#10B981" />
                                    <Text style={styles.verifiedTxt}>VERIFIED STOCK</Text>
                                </View>
                                <Text style={styles.promoTitle}>Hire Machines Anywhere.</Text>
                                <Text style={styles.promoSub}>Professional grade equipment starting at ₹499/day.</Text>
                            </View>
                            <Ionicons name="construct" size={80} color="rgba(255,255,255,0.1)" style={styles.promoIcon} />
                        </LinearGradient>

                        <View style={styles.resultsHeader}>
                            <Text style={styles.resultsTitle}>{filtered.length} Machines Found</Text>
                            <TouchableOpacity onPress={() => setOnlyAvailable(!onlyAvailable)} style={[styles.availToggle, onlyAvailable && styles.availToggleActive]}>
                                <View style={[styles.toggleDot, onlyAvailable && styles.toggleDotActive]} />
                                <Text style={[styles.toggleText, onlyAvailable && styles.toggleTextActive]}>{onlyAvailable ? "In Stock" : "All"}</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.grid}>
                            {filtered.map((item) => {
                                const cartItem = cart.find((c) => String(c.id) === String(item.id)) || null;
                                return (
                                    <View key={String(item.id)} style={styles.gridItem}>
                                        <EquipmentCard
                                            id={item.id}
                                            item={item}
                                            onPress={() => setSelectedItem(item)}
                                            onAddToCart={() => mergeIntoCart(addToCartPayload(item, "buy"))}
                                            cartItem={cartItem ? { quantity: cartItem.quantity, selectedMode: cartItem.selectedMode } : null}
                                            onInc={() => incrementItemById(item.id)}
                                            onRemove={() => removeItemById(item.id)}
                                        />
                                    </View>
                                );
                            })}
                            {filtered.length === 0 && (
                                <View style={styles.emptyBox}>
                                    <Ionicons name="construct-outline" size={48} color="#CBD5E1" />
                                    <Text style={styles.emptyTitle}>No machines found</Text>
                                    <Text style={styles.emptySub}>Try adjusting your filters or search terms.</Text>
                                </View>
                            )}
                        </View>
                    </>
                )}
                <View style={{ height: 100 }} />
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: "#FFF" },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 8,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 3,
    },
    locationRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
    locationText: { fontSize: 12, color: '#666', fontWeight: '500', marginLeft: 3, marginRight: 2 },
    brandName: { fontSize: 22, fontWeight: '900', color: '#1C1C1C', letterSpacing: -0.5 },
    headerRight: { flexDirection: 'row', alignItems: 'center' },
    hdrBtn: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: '#F5F5F5', justifyContent: 'center', alignItems: 'center',
    },
    notifDot: {
        position: 'absolute', top: 0, right: 0,
        backgroundColor: '#FF3B30', minWidth: 16, height: 16, borderRadius: 8,
        justifyContent: 'center', alignItems: 'center', paddingHorizontal: 2,
        borderWidth: 1.5, borderColor: '#fff'
    },
    searchRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 15, marginTop: 15 },
    searchBox: { flex: 1, height: 54, backgroundColor: '#F1F5F9', borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15 },
    searchInp: { flex: 1, fontSize: 15, color: '#1E293B', fontWeight: '600' },
    filterFab: { width: 54, height: 54, borderRadius: 16, backgroundColor: '#059669', marginLeft: 12, justifyContent: 'center', alignItems: 'center', elevation: 4 },

    catScroll: { paddingHorizontal: 20 },
    catChip: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, backgroundColor: '#F8FAFC', marginRight: 10, borderWidth: 1, borderColor: '#E2E8F0', height: 40 },
    catChipActive: { backgroundColor: '#1E293B', borderColor: '#1E293B' },
    catText: { fontSize: 13, fontWeight: '700', color: '#64748B' },
    catTextActive: { color: '#FFF' },

    mainScroll: { paddingBottom: 40 },
    loaderBox: { paddingVertical: 100, alignItems: 'center' },
    loaderTxt: { marginTop: 15, color: '#64748B', fontWeight: '600' },

    promoCard: { margin: 20, borderRadius: 24, padding: 24, overflow: 'hidden' },
    promoLeft: { zIndex: 2 },
    verifiedTag: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginBottom: 12 },
    verifiedTxt: { color: '#FFF', fontSize: 9, fontWeight: '900', marginLeft: 5, letterSpacing: 0.5 },
    promoTitle: { color: '#FFF', fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
    promoSub: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 6, lineHeight: 18, maxWidth: '80%' },
    promoIcon: { position: 'absolute', right: -10, bottom: -10, zIndex: 1 },

    resultsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
    resultsTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
    availToggle: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
    availToggleActive: { backgroundColor: '#DCFCE7' },
    toggleDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#94A3B8', marginRight: 6 },
    toggleDotActive: { backgroundColor: '#10B981' },
    toggleText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
    toggleTextActive: { color: '#065F46' },

    grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12 },
    gridItem: { width: '50%', padding: 8 },

    emptyBox: { width: '100%', alignItems: 'center', paddingVertical: 60 },
    emptyTitle: { fontSize: 18, fontWeight: '900', color: '#475569', marginTop: 15 },
    emptySub: { fontSize: 14, color: '#94A3B8', marginTop: 6 },
});

export default EquipmentScreen;
