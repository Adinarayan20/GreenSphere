import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from "expo-location";
import { useRouter, Stack } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import React, { useCallback, useEffect, useState, useRef } from "react";
import {
    ActivityIndicator,
    Animated,
    Dimensions,
    FlatList,
    Image,
    ImageBackground,
    Linking,
    Platform,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { Image as ExpoImage } from 'expo-image';
import { API_KEYS } from "../../constants/config";
import { BlurView as ExpoBlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import i18n from "../../i18n";
import { auth, db } from "../../lib/firebase";
import { onCartChange } from "../../lib/cartEvents";

const { width } = Dimensions.get("window");

const OPENWEATHER_API_KEY = API_KEYS.openWeatherApi;
const NEWS_API_KEY = API_KEYS.newsApi;
const HEADER_IMAGE = require("../../assets/images/agriculture_header_bg.png");

type NewsItem = {
    id: string;
    title: string;
    description?: string;
    url?: string;
    image?: string | null;
    publishedAt?: string;
    source?: string;
};

const BANNERS = [
    { 
        id: '1', 
        title: 'New PM-Kisan Installment', 
        desc: 'Check your status now', 
        image: 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=800',
        color: ['#3BB143', '#2D8A33']
    },
    { 
        id: '2', 
        title: 'Trending Equipment', 
        desc: 'Rent latest machinery at 20% off', 
        image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',
        color: ['#1F2937', '#111827']
    },
    { 
        id: '3', 
        title: 'Crop Protection Tips', 
        desc: 'Expert guide for monsoon season', 
        image: 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=800',
        color: ['#10B981', '#059669']
    },
];

const CATEGORIES = [
    { id: "crops", title: 'Crops', emoji: "🌱", route: "tabs/crops", color: '#E0F2F1' },
    { id: "schemes", title: 'Schemes', emoji: "🏛️", route: "tabs/schemes", color: '#E3F2FD' },
    { id: "equipments", title: 'Equipment', emoji: "🚜", route: "tabs/equipments", color: '#FFF3E0' },
];

export default function Home() {
    const router = useRouter();
    const user = auth.currentUser;
    const [name, setName] = useState<string | null>(null);
    const [news, setNews] = useState<NewsItem[]>([]);
    const [newsLoading, setNewsLoading] = useState(false);
    const [weather, setWeather] = useState<any>(null);
    const [weatherLoading, setWeatherLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [activeBanner, setActiveBanner] = useState(0);
    const [cartCount, setCartCount] = useState(0);

    // Load live cart count and subscribe to changes
    useEffect(() => {
        const CART_KEY = "@myapp_cart";
        const loadCount = async () => {
            try {
                const raw = await AsyncStorage.getItem(CART_KEY);
                const parsed = raw ? JSON.parse(raw) : [];
                const total = parsed.reduce((s: number, it: any) => s + (Number(it.quantity) || 0), 0);
                setCartCount(total);
            } catch (_) {}
        };
        loadCount();
        const unsub = onCartChange(loadCount);
        return () => { unsub(); };
    }, []);

    useEffect(() => {
        fetchUserName();
        (async () => {
            await Promise.all([loadCachedNews(), loadCachedWeather()]);
            fetchWeather();
            fetchNews();
        })();
    }, []);

    const fetchUserName = async () => {
        if (!user) return;
        try {
            const userDoc = await getDoc(doc(db, "users", user.uid));
            if (userDoc.exists()) {
                const data = userDoc.data();
                setName(data?.fullName || data?.name || user.displayName || user.email?.split("@")[0] || "Farmer");
            } else {
                setName(user.displayName || user.email?.split("@")[0] || "Farmer");
            }
        } catch (e) {
            setName(user.displayName || "Farmer");
        }
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return "Good Morning";
        if (hour < 17) return "Good Afternoon";
        return "Good Evening";
    };

    const loadCachedNews = async () => {
        const raw = await AsyncStorage.getItem("gs_apitube_news");
        if (raw) setNews(JSON.parse(raw));
    };

    const loadCachedWeather = async () => {
        const raw = await AsyncStorage.getItem("gs_tomorrow_weather");
        if (raw) setWeather(JSON.parse(raw));
    };

    const fetchNews = useCallback(async () => {
        setNewsLoading(true);
        try {
            const apiKey = NEWS_API_KEY;
            const query = encodeURIComponent("agriculture OR farming OR crops");
            const url = `https://newsapi.org/v2/everything?q=${query}&language=en&sortBy=publishedAt&pageSize=10&apiKey=${apiKey}`;
            const res = await fetch(url);
            if (res.ok) {
                const json = await res.json();
                const mapped = (json.articles || []).slice(0, 10).map((a: any, idx: number) => ({
                    id: a.url || `news-${idx}`,
                    title: a.title || "No title",
                    description: a.description || "",
                    url: a.url || "",
                    image: a.urlToImage || null,
                    publishedAt: a.publishedAt || "",
                    source: a.source?.name || "Unknown",
                }));
                setNews(mapped);
                await AsyncStorage.setItem("gs_apitube_news", JSON.stringify(mapped));
            }
        } catch (e) {
            console.warn("fetchNews error:", e);
        } finally {
            setNewsLoading(false);
        }
    }, []);

    const fetchWeather = useCallback(async () => {
        setWeatherLoading(true);
        try {
            const apiKey = OPENWEATHER_API_KEY;
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status === "granted") {
                const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
                const url = `https://api.openweathermap.org/data/2.5/weather?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&units=metric&appid=${apiKey}`;
                const res = await fetch(url);
                if (res.ok) {
                    const json = await res.json();
                    const data = {
                        temp: json.main?.temp,
                        desc: json.weather?.[0]?.description,
                        city: json.name,
                        icon: json.weather?.[0]?.icon
                    };
                    setWeather(data);
                    await AsyncStorage.setItem("gs_tomorrow_weather", JSON.stringify(data));
                }
            }
        } catch (e) {
            console.warn("fetchWeather error:", e);
        } finally {
            setWeatherLoading(false);
        }
    }, []);

    const openArticle = (url?: string) => {
        if (!url) return;
        Linking.canOpenURL(url).then((supported) => {
            if (supported) Linking.openURL(url);
            else console.warn("Can't open URL:", url);
        });
    };

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        Promise.all([fetchWeather(), fetchNews(), fetchUserName()]).finally(() => setRefreshing(false));
    }, [fetchWeather, fetchNews, fetchUserName]);

    const bannerScrollX = useRef(new Animated.Value(0)).current;

    const renderBanner = ({ item, index }: { item: typeof BANNERS[0], index: number }) => (
        <TouchableOpacity 
            style={styles.bannerItem} 
            activeOpacity={0.9}
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
        >
            <ExpoImage 
                source={{ uri: item.image }} 
                style={StyleSheet.absoluteFill} 
                contentFit="cover"
                transition={500}
            />
            <LinearGradient 
                colors={['transparent', 'rgba(0,0,0,0.8)']} 
                style={StyleSheet.absoluteFill} 
            />
            <View style={styles.bannerContent}>
                <Text style={styles.bannerTitle}>{item.title}</Text>
                <Text style={styles.bannerDesc}>{item.desc}</Text>
                <TouchableOpacity style={styles.bannerBtn} activeOpacity={0.8}>
                    <Text style={styles.bannerBtnText}>Check Update</Text>
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    );

    const handleBannerScroll = (e: any) => {
        const offset = e.nativeEvent.contentOffset.x;
        const index = Math.round(offset / (width - 48));
        setActiveBanner(index);
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
            

            <ScrollView 
                style={{ flex: 1 }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFFFFF" />
                }
            >
                {/* Hero Header - Verification Mode (No Image) */}
                <View style={styles.heroBackground}>
                    <LinearGradient colors={['#1F2937', '#111827', '#F9FAFB']} style={StyleSheet.absoluteFill} />
                    <View style={styles.heroContent}>
                        <View style={styles.heroTopRow}>
                            <View>
                                <Text style={styles.heroGreeting}>{getGreeting()},</Text>
                                <Text style={styles.heroName}>{name || "Farmer"}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <TouchableOpacity 
                                    style={[styles.heroCart, { marginRight: 12 }]} 
                                    onPress={() => {
                                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                        router.push('/profile');
                                    }}
                                >
                                    <Ionicons name="person" size={24} color="#FFFFFF" />
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={styles.heroCart} 
                                    onPress={() => {
                                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                        router.push('/cart');
                                    }}
                                >
                                    <Ionicons name="cart" size={28} color="#FFFFFF" />
                                    {cartCount > 0 && (
                                        <View style={styles.cartBadge}>
                                            <Text style={styles.cartBadgeText}>{cartCount > 99 ? '99+' : String(cartCount)}</Text>
                                        </View>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                        
                        {/* Immersive Weather Widget */}
                        <TouchableOpacity 
                            style={styles.weatherWidgetContainer} 
                            activeOpacity={0.9}
                            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
                        >
                            <BlurView intensity={Platform.OS === 'ios' ? 40 : 80} style={styles.weatherWidget}>
                                <View style={styles.weatherInfo}>
                                    <View>
                                        <Text style={styles.weatherTemp}>{weather?.temp ? `${Math.round(weather.temp)}°` : '--°'}</Text>
                                        <Text style={styles.weatherDesc}>{weather?.desc || 'Fetching...'}</Text>
                                    </View>
                                    <View style={styles.weatherDivider} />
                                    <View style={{ flex: 1 }}>
                                        <View style={styles.weatherDetail}>
                                            <Ionicons name="location" size={14} color="#FFFFFF" />
                                            <Text style={styles.weatherCity} numberOfLines={1}>{weather?.city || 'Location'}</Text>
                                        </View>
                                        <Text style={styles.weatherTip}>{i18n.t('current_weather')}</Text>
                                    </View>
                                </View>
                                <View style={styles.weatherIconContainer}>
                                    <Ionicons name="partly-sunny" size={44} color="#FFD700" />
                                </View>
                            </BlurView>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Categories - Instagram Style Stories */}
                <View style={styles.discoverySection}>
                    <View style={styles.discoveryHeader}>
                        <Text style={styles.discoveryTitle}>{i18n.t('quick_access')}</Text>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storyContainer}>
                        {CATEGORIES.map((cat) => (
                            <TouchableOpacity 
                                key={cat.id} 
                                style={styles.storyItem} 
                                onPress={() => {
                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                                    router.push(cat.route as any);
                                }}
                            >
                                <LinearGradient
                                    colors={['#E0F2F1', cat.color, '#FFFFFF']}
                                    style={styles.storyRing}
                                >
                                    <View style={[styles.storyCircle, { backgroundColor: '#FFFFFF' }]}>
                                        <Text style={styles.storyEmoji}>{cat.emoji}</Text>
                                    </View>
                                </LinearGradient>
                                <Text style={styles.storyTitle}>{cat.title}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>


                {/* Banner Banners Carousel */}
                <View style={styles.bannerSection}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Promotions</Text>
                    </View>
                    <FlatList
                        data={BANNERS}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        onScroll={handleBannerScroll}
                        renderItem={renderBanner}
                        keyExtractor={it => it.id}
                        snapToInterval={width - 40}
                        decelerationRate="fast"
                        contentContainerStyle={styles.bannerList}
                    />
                    <View style={styles.dotsContainer}>
                        {BANNERS.map((_, i) => (
                            <View key={i} style={[styles.dot, activeBanner === i && styles.activeDot]} />
                        ))}
                    </View>
                </View>

                {/* Section Titles */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Discovery Feed</Text>
                    <TouchableOpacity>
                        <Text style={styles.viewAll}>View More</Text>
                    </TouchableOpacity>
                </View>

                {/* Discovery Feed - Cards */}
                <View style={styles.feedContainer}>
                    {newsLoading && news.length === 0 ? (
                        <ActivityIndicator style={{ padding: 40 }} color="#3BB143" />
                    ) : (
                        news.map((item, idx) => (
                            <TouchableOpacity 
                                key={item.id} 
                                style={styles.feedCard} 
                                activeOpacity={0.9} 
                                onPress={() => {
                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                    openArticle(item.url);
                                }}
                            >
                                {item.image && (
                                    <ExpoImage 
                                        source={{ uri: item.image }} 
                                        style={styles.feedImage} 
                                        transition={300}
                                        contentFit="cover"
                                    />
                                )}
                                <View style={styles.feedContent}>
                                    <View style={styles.feedMetadata}>
                                        <View style={styles.sourceTag}>
                                            <Text style={styles.feedSource}>{item.source}</Text>
                                        </View>
                                        <Text style={styles.feedTime}>Trending</Text>
                                    </View>
                                    <Text style={styles.feedTitle} numberOfLines={2}>{item.title}</Text>
                                    <View style={styles.feedActions}>
                                        <TouchableOpacity style={styles.feedActionItem}>
                                            <Ionicons name="chatbubble-outline" size={18} color="#6B7280" />
                                            <Text style={styles.actionText}>12</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity style={styles.feedActionItem}>
                                            <Ionicons name="paper-plane-outline" size={18} color="#6B7280" />
                                        </TouchableOpacity>
                                        <TouchableOpacity style={[styles.feedActionItem, { marginLeft: 'auto' }]}>
                                            <Ionicons name="bookmark-outline" size={18} color="#6B7280" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </TouchableOpacity>
                        ))
                    )}
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
}

function BlurView({ intensity, style, children }: { intensity: number, style?: any, children?: React.ReactNode }) {
    if (Platform.OS === 'web') {
        return <View style={[style, { backgroundColor: `rgba(255,255,255,${intensity / 100})`, borderRadius: 24 }]}>{children}</View>;
    }
    return (
        <ExpoBlurView intensity={intensity} tint="light" style={[style, { borderRadius: 24, overflow: 'hidden' }]}>
            {children}
        </ExpoBlurView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    headerIcon: { marginLeft: 12, padding: 4 },
    
    heroBackground: {
        width: '100%',
        height: 350,
        paddingTop: Platform.OS === 'ios' ? 80 : 60,
    },
    heroContent: { 
        flex: 1, 
        justifyContent: 'space-between', 
        paddingBottom: 55,
        paddingHorizontal: 20,
    },
    heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    heroGreeting: { color: 'rgba(255,255,255,0.85)', fontSize: 16, fontWeight: '600', letterSpacing: 0.5 },
    heroName: { color: '#FFFFFF', fontSize: 32, fontWeight: '900', marginTop: 2, letterSpacing: -0.5 },
    heroCart: { padding: 8, position: 'relative', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12 },
    notifBadge: {
        position: 'absolute',
        top: 2,
        right: 2,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#FF3B30',
        borderWidth: 1.5,
        borderColor: '#3BB143',
    },
    cartBadge: {
        position: 'absolute',
        top: -6,
        right: -6,
        minWidth: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#EF4444',
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 4,
    },
    cartBadgeText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '800',
        lineHeight: 12,
    },
    
    weatherWidgetContainer: {
        marginTop: 16,
        borderRadius: 24,
        overflow: 'hidden',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    weatherWidget: {
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    weatherInfo: { flex: 1, flexDirection: 'row', alignItems: 'center' },
    weatherTemp: { color: '#FFFFFF', fontSize: 40, fontWeight: '900' },
    weatherDesc: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', textTransform: 'capitalize', opacity: 0.9 },
    weatherDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 20 },
    weatherDetail: { flexDirection: 'row', alignItems: 'center' },
    weatherCity: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', marginLeft: 4 },
    weatherIconContainer: { marginLeft: 12, alignItems: 'center', justifyContent: 'center' },
    weatherTip: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600', marginTop: 4 },
    
    discoverySection: { paddingVertical: 12, backgroundColor: '#FFFFFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, marginTop: -30 },
    discoveryHeader: { paddingHorizontal: 24, marginBottom: 16 },
    discoveryTitle: { fontSize: 18, fontWeight: '900', color: '#111827' },
    storyContainer: { paddingLeft: 24, paddingRight: 12 },
    storyItem: { alignItems: 'center', marginRight: 20, width: 80 },
    storyRing: {
        width: 72,
        height: 72,
        borderRadius: 36,
        padding: 3,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    storyCircle: {
        width: '100%',
        height: '100%',
        borderRadius: 33,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    storyEmoji: { fontSize: 28 },
    storyTitle: { fontSize: 12, fontWeight: '700', color: '#374151', textAlign: 'center' },
    
    bannerSection: { paddingVertical: 16 },
    bannerList: { paddingHorizontal: 24 },
    bannerItem: {
        width: width - 48,
        height: 180,
        marginRight: 12,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: '#E5E7EB',
    },
    bannerContent: { 
        position: 'absolute', 
        bottom: 0, 
        left: 0, 
        right: 0, 
        padding: 20, 
        justifyContent: 'flex-end' 
    },
    bannerTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
    bannerDesc: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '600', marginTop: 4, marginBottom: 12 },
    bannerBtn: {
        alignSelf: 'flex-start',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 14,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    bannerBtnText: { color: '#111827', fontWeight: '800', fontSize: 13 },
    dotsContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#E5E7EB', marginHorizontal: 3 },
    activeDot: { width: 16, backgroundColor: '#3BB143' },
    
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        marginTop: 12,
        marginBottom: 16,
    },
    sectionTitle: { fontSize: 20, fontWeight: '900', color: '#1F2937' },
    viewAll: { fontSize: 14, fontWeight: '700', color: '#3BB143' },
    
    feedContainer: { paddingHorizontal: 24 },
    feedCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        marginBottom: 20,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        overflow: 'hidden',
    },
    feedImage: { width: '100%', height: 240 },
    feedContent: { padding: 20 },
    feedMetadata: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, justifyContent: 'space-between' },
    sourceTag: {
        backgroundColor: '#EBF7EE',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    feedSource: { fontSize: 11, fontWeight: '800', color: '#3BB143', textTransform: 'uppercase' },
    feedTime: { fontSize: 12, color: '#6B7280', fontWeight: '600' },
    feedTitle: { fontSize: 18, fontWeight: '800', color: '#111827', lineHeight: 26 },
    feedActions: { flexDirection: 'row', marginTop: 20, alignItems: 'center' },
    feedActionItem: { marginRight: 24, flexDirection: 'row', alignItems: 'center' },
    actionText: { marginLeft: 6, fontSize: 13, color: '#6B7280', fontWeight: '600' },
    
    toolkitSection: { paddingVertical: 12 },
    toolkitList: { paddingHorizontal: 24 },
    toolkitCard: {
        width: 150,
        padding: 16,
        borderRadius: 20,
        marginRight: 12,
        alignItems: 'center',
    },
    toolkitIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    toolkitLabel: { fontSize: 14, fontWeight: '800', color: '#111827' },
    toolkitSub: { fontSize: 11, color: '#6B7280', marginTop: 2, fontWeight: '600' },
});
