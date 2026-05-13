import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRouter } from "expo-router";
import { collection, getDocs, limit, query } from "firebase/firestore";
import { getDownloadURL, ref as storageRef } from "firebase/storage";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    Dimensions,
    Image,
    Platform,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from 'expo-haptics';
import CropCard from "../../components/crop/cropcard";
import CropDetailContent from "../../components/crop/cropdetail";
import { db, storage } from "../../lib/firebase";

const { width, height } = Dimensions.get('window');

type Crop = {
    id: string;
    name: string;
    scientificName?: string;
    isRare?: boolean;
    season: string;
    category: string;
    imageUrl?: string;
    image_url?: string;
    [key: string]: any;
};

const SEASONS = [
    { name: "Winter", image: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=400", emoji: "❄️" },
    { name: "Summer", image: "https://images.unsplash.com/photo-1500382017468-9049fee74a62?w=400", emoji: "☀️" },
    { name: "Monsoon", image: "https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?w=400", emoji: "🌧️" },
    { name: "Autumn", image: "https://images.unsplash.com/photo-1444491741275-3747c53c99b4?w=400", emoji: "🍂" },
    { name: "Spring", image: "https://images.unsplash.com/photo-1491147334573-44cbb4602074?w=400", emoji: "🌸" },
];

const CATEGORIES = [
    { id: "crops", title: 'Crops', emoji: "🌱", route: "tabs/crops", color: '#E0F2F1' },
    { id: "schemes", title: 'Schemes', emoji: "🏛️", route: "tabs/schemes", color: '#E3F2FD' },
    { id: "equipments", title: 'Equipment', emoji: "tabs/equipments", route: "tabs/equipments", color: '#FFF3E0' },
    { id: "weather", title: 'Weather', emoji: "🌦️", route: "tabs/recommend", color: '#F3E5F5' },
    { id: "market", title: 'Market', emoji: "📈", route: "tabs/equipments", color: '#FCE4EC' },
    { id: "ai", title: 'AI Assist', emoji: "🤖", route: "tabs/recommend", color: '#F1F8E9' },
];
const SOIL_TYPES = [
    { name: "Loamy", color: "#F0FDF4", icon: "water" },
    { name: "Clay", color: "#FFFBEB", icon: "layers" },
    { name: "Sandy", color: "#FEF2F2", icon: "sunny" },
    { name: "Black", color: "#F8FAFC", icon: "color-fill" },
    { name: "Alluvial", color: "#ECFDF5", icon: "infinite" },
];

export default function RecommendScreen() {
    const [allItems, setAllItems] = useState<Crop[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedSeason, setSelectedSeason] = useState<string | null>(null);
    const [selectedSoil, setSelectedSoil] = useState<string | null>(null);
    const [wizardResults, setWizardResults] = useState<Crop[] | null>(null);
    const [selectedCrop, setSelectedCrop] = useState<Crop | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [statusMsg, setStatusMsg] = useState("Analyzing...");

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const router = useRouter();

    const currentSeason = useMemo(() => {
        const month = new Date().getMonth();
        if (month >= 10 || month <= 1) return "Winter";
        if (month >= 2 && month <= 5) return "Summer";
        return "Monsoon";
    }, []);

    const defaultRecommendations = useMemo(() => {
        if (allItems.length === 0) return [];
        return allItems
            .filter(c => c.season?.toLowerCase().includes(currentSeason.toLowerCase()))
            .sort(() => 0.5 - Math.random())
            .slice(0, 10);
    }, [allItems, currentSeason]);

    useEffect(() => { 
        loadData(); 
        Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }).start();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const q = query(collection(db, "crops"), limit(100));
            const snap = await getDocs(q);
            const items = await Promise.all(snap.docs.map(async d => {
                const data = d.data();
                let img = data.imageUrl;
                if (!img && data.imagePath) {
                    try { img = await getDownloadURL(storageRef(storage, data.imagePath)); } catch (e) { }
                }
                return { 
                    id: d.id, 
                    ...data, 
                    name: data.name ?? 'Unknown', 
                    imageUrl: img, 
                    image_url: img,
                    season: data.season ?? 'All Season',
                    category: data.category ?? 'Crop'
                } as Crop;
            }));
            setAllItems(items);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleFindCrops = () => {
        if (!selectedSeason || !selectedSoil) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setIsProcessing(true);
        
        const msgs = ["Decoding Mineral Profile...", "Benchmarking Climate Data...", "Species Matching...", "Finalizing Dossier..."];
        let mIdx = 0;
        const interval = setInterval(() => {
            if (mIdx < msgs.length) setStatusMsg(msgs[mIdx++]);
        }, 400);

        // Premium Processing Delay
        setTimeout(() => {
            clearInterval(interval);
            let filtered = allItems;
            if (selectedSeason) filtered = filtered.filter(c => c.season?.toLowerCase().includes(selectedSeason.toLowerCase()));
            if (selectedSoil) {
                const q = selectedSoil.toLowerCase();
                filtered = filtered.filter(c => 
                    JSON.stringify(c).toLowerCase().includes(q) || 
                    (c.soilTypeAndMedium && c.soilTypeAndMedium.toLowerCase().includes(q))
                );
            }
            setWizardResults(filtered);
            setIsProcessing(false);
            setStatusMsg("Analyzing...");
        }, 1800);
    };

    if (selectedCrop) {
        return (
            <View style={styles.container}>
                <StatusBar barStyle="light-content" translucent />
                <View style={styles.immersiveHdr}>
                    <TouchableOpacity onPress={() => setSelectedCrop(null)} style={styles.hdrBtn}>
                        <Ionicons name="chevron-back" size={24} color="#FFF" />
                    </TouchableOpacity>
                    <View style={styles.hdrActions}>
                         <TouchableOpacity style={styles.hdrBtn} onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}>
                           <Ionicons name="share-outline" size={22} color="#FFF" />
                         </TouchableOpacity>
                         <TouchableOpacity 
                           style={[styles.hdrBtn, {marginLeft: 10}]}
                           onPress={() => {
                             Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                             router.push('/cart');
                           }}
                         >
                           <Ionicons name="cart-outline" size={22} color="#FFF" />
                         </TouchableOpacity>
                    </View>
                </View>
                <CropDetailContent crop={selectedCrop as any} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
            
            {/* GLASSMORPHIC APP BAR */}
            <View style={styles.appBar}>
                <SafeAreaView edges={['top']}>
                    <View style={styles.appBarInner}>
                        <View style={styles.brandBox}>
                            <View style={styles.brandIcon}><Ionicons name="sparkles" size={18} color="#FFF" /></View>
                            <View>
                                <Text style={styles.brandTitle}>Greensphere AI</Text>
                                <View style={styles.statusRow}>
                                    <View style={styles.statusDot} />
                                    <Text style={styles.statusText}>Precision Oracle Active</Text>
                                </View>
                            </View>
                        </View>
                        <TouchableOpacity 
                            style={styles.profileBtn}
                            onPress={() => router.push('/profile')}
                        >
                            <Image source={{ uri: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100' }} style={styles.profileImg} />
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </View>

            <ScrollView 
                contentContainerStyle={styles.scrollContent} 
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} tintColor="#059669" />}
            >
                <Animated.View style={{ opacity: fadeAnim }}>
                    {/* PREMIUM AI HERO SECTION */}
                    <View style={styles.heroSection}>
                        <LinearGradient colors={["#064E3B", "#059669"]} start={{x:0, y:0}} end={{x:1, y:1}} style={styles.heroInner}>
                            <View style={styles.heroContent}>
                                <View style={styles.aiTag}><Text style={styles.aiTagText}>RESEARCH ASSISTANT</Text></View>
                                <Text style={styles.heroHeadline}>Discover the Perfect{"\n"}Crop for Your Land</Text>
                                <Text style={styles.heroSub}>Leveraging satellite data and soil analytics to optimize your yield.</Text>
                            </View>
                            <View style={styles.heroDecorator}>
                                <Ionicons name="analytics" size={120} color="rgba(255,255,255,0.1)" />
                            </View>
                        </LinearGradient>
                    </View>

                    {/* WIZARD: SEASONAL STORIES */}
                    <View style={styles.wizardSection}>
                        <View style={styles.sectionHeading}>
                            <Text style={styles.sectionTitle}>Pick Season</Text>
                            <Text style={styles.sectionPath}>Step 1 of 2</Text>
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storyScroll}>
                            {SEASONS.map((s) => (
                                <TouchableOpacity 
                                    key={s.name} 
                                    activeOpacity={0.9} 
                                    onPress={() => {
                                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                        setSelectedSeason(s.name);
                                    }}
                                    style={styles.storyItem}
                                >
                                    <View style={[styles.storyFrame, selectedSeason === s.name && styles.storyFrameActive]}>
                                        <Image source={{ uri: s.image }} style={styles.storyImg} />
                                        {selectedSeason === s.name && (
                                            <BlurView intensity={20} style={styles.storyOverlay}>
                                                <Ionicons name="checkmark-circle" size={32} color="#FFF" />
                                            </BlurView>
                                        )}
                                    </View>
                                    <Text style={[styles.storyLabel, selectedSeason === s.name && styles.storyLabelActive]}>{s.name}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    {/* WIZARD: SOIL TILES */}
                    <View style={styles.wizardSection}>
                        <View style={styles.sectionHeading}>
                            <Text style={styles.sectionTitle}>Soil Chemistry</Text>
                            <Text style={styles.sectionPath}>Step 2 of 2</Text>
                        </View>
                        <View style={styles.soilGrid}>
                            {SOIL_TYPES.map((st) => (
                                <TouchableOpacity 
                                    key={st.name} 
                                    activeOpacity={0.8}
                                    onPress={() => {
                                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                        setSelectedSoil(st.name);
                                    }}
                                    style={[styles.soilTile, { backgroundColor: st.color }, selectedSoil === st.name && styles.soilTileActive]}
                                >
                                    <View style={styles.soilIconBox}>
                                        <Ionicons name={st.icon as any} size={22} color={selectedSoil === st.name ? "#FFF" : "#6B7280"} />
                                    </View>
                                    <Text style={[styles.soilLabel, selectedSoil === st.name && styles.soilLabelActive]}>{st.name}</Text>
                                    {selectedSoil === st.name && <View style={styles.soilActiveIndicator} />}
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* ACTION HUB */}
                    <View style={styles.actionHub}>
                        <TouchableOpacity 
                            style={[styles.primaryBtn, (!selectedSeason || !selectedSoil) && styles.primaryBtnDisabled]}
                            onPress={handleFindCrops}
                            disabled={!selectedSeason || !selectedSoil || isProcessing}
                        >
                            <LinearGradient 
                                colors={(!selectedSeason || !selectedSoil) ? ["#E5E7EB", "#D1D5DB"] : ["#059669", "#10B981"]}
                                start={{x:0, y:0}} end={{x:1, y:0}}
                                style={styles.btnGradient}
                            >
                                {isProcessing ? (
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <ActivityIndicator color="#FFF" size="small" />
                                        <Text style={[styles.btnText, {marginLeft: 10}]}>{statusMsg}</Text>
                                    </View>
                                ) : (
                                    <>
                                        <Text style={styles.btnText}>Generate Precision Report</Text>
                                        <Ionicons name="sparkles-outline" size={18} color="#FFF" style={{marginLeft: 8}} />
                                    </>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>
                        
                        {wizardResults && (
                            <TouchableOpacity onPress={() => setWizardResults(null)} style={styles.clearResultsRow}>
                                <Text style={styles.clearText}>Reset Analysis</Text>
                                <Ionicons name="refresh" size={14} color="#94A3B8" />
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* RESULTS SECTION */}
                    <View style={styles.resultsContainer}>
                        <View style={styles.resultsHdr}>
                            <Text style={styles.resultsTitle}>
                                {wizardResults ? `OPTIMAL MATCHES (${wizardResults.length})` : `SYSTEM DEFAULTS (${currentSeason.toUpperCase()})`}
                            </Text>
                            <View style={styles.hdrBadge}><Text style={styles.hdrBadgeText}>V2.4</Text></View>
                        </View>

                        {isProcessing ? (
                            <View style={styles.processingBox}>
                                <ActivityIndicator color="#059669" />
                                <Text style={styles.processingText}>Consulting Agricultural Database...</Text>
                            </View>
                        ) : (
                            <View style={styles.grid}>
                                {(wizardResults || defaultRecommendations).map((item) => (
                                    <View key={item.id} style={styles.cardWrapper}>
                                        <CropCard item={item} onPress={() => setSelectedCrop(item)} />
                                    </View>
                                ))}
                                {wizardResults?.length === 0 && (
                                    <View style={styles.emptyDossier}>
                                        <View style={styles.emptyIconCircle}>
                                            <Ionicons name="search-outline" size={32} color="#94A3B8" />
                                        </View>
                                        <Text style={styles.emptyLabel}>No Strategic Matches</Text>
                                        <Text style={styles.emptySub}>We couldn't find a 100% match for this specific soil/season combination.</Text>
                                    </View>
                                )}
                            </View>
                        )}
                    </View>
                </Animated.View>
                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#FFFFFF" },
    
    // Header
    appBar: { backgroundColor: "#FFF", borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
    appBarInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
    brandBox: { flexDirection: 'row', alignItems: 'center' },
    brandIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#059669", justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    brandTitle: { fontSize: 17, fontWeight: '900', color: '#1E293B', letterSpacing: -0.3 },
    statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 1 },
    statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981', marginRight: 6 },
    statusText: { fontSize: 11, color: '#64748B', fontWeight: '600' },
    profileBtn: { width: 36, height: 36, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: '#E2E8F0' },
    profileImg: { width: '100%', height: '100%' },

    scrollContent: { paddingBottom: 40 },

    // Hero
    heroSection: { padding: 20 },
    heroInner: { borderRadius: 28, padding: 24, paddingVertical: 32, overflow: 'hidden', elevation: 12, shadowColor: '#059669', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.2, shadowRadius: 20 },
    heroContent: { zIndex: 2 },
    aiTag: { backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, marginBottom: 12 },
    aiTagText: { color: '#FFF', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
    heroHeadline: { fontSize: 26, fontWeight: '900', color: '#FFF', letterSpacing: -0.5, lineHeight: 32 },
    heroSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 8, lineHeight: 20, maxWidth: '85%' },
    heroDecorator: { position: 'absolute', right: -20, bottom: -20, zIndex: 1 },

    // Wizard
    wizardSection: { marginTop: 20 },
    sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, marginBottom: 16 },
    sectionTitle: { fontSize: 19, fontWeight: '900', color: '#1E293B', letterSpacing: -0.3 },
    sectionPath: { fontSize: 11, color: '#94A3B8', fontWeight: '800', letterSpacing: 0.5 },
    
    storyScroll: { paddingLeft: 20, paddingRight: 10 },
    storyItem: { alignItems: 'center', marginRight: 18 },
    storyFrame: { width: 84, height: 84, borderRadius: 42, borderWidth: 3, borderColor: 'transparent', padding: 2, backgroundColor: '#F8FAFC' },
    storyFrameActive: { borderColor: '#059669' },
    storyImg: { width: '100%', height: '100%', borderRadius: 40 },
    storyOverlay: { ...StyleSheet.absoluteFillObject, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
    storyLabel: { fontSize: 12, fontWeight: '700', color: '#64748B', marginTop: 10 },
    storyLabelActive: { color: '#1E293B', fontWeight: '900' },

    soilGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20 },
    soilTile: { width: (width - 64) / 3, height: 95, borderRadius: 22, padding: 12, borderWidth: 1, borderColor: 'rgba(0,0,0,0.03)', justifyContent: 'center', alignItems: 'center' },
    soilTileActive: { backgroundColor: '#059669', borderColor: '#059669', shadowColor: '#059669', shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 },
    soilIconBox: { width: 36, height: 36, borderRadius: 18, marginBottom: 8, justifyContent: 'center', alignItems: 'center' },
    soilLabel: { fontSize: 13, fontWeight: '700', color: '#475569' },
    soilLabelActive: { color: '#FFF', fontWeight: '900' },
    soilActiveIndicator: { position: 'absolute', top: 8, right: 8, width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFF' },

    // Action
    actionHub: { paddingHorizontal: 20, marginTop: 30, alignItems: 'center' },
    primaryBtn: { width: '100%', height: 64, borderRadius: 22, overflow: 'hidden', elevation: 8, shadowColor: '#059669', shadowOffset: {width: 0, height: 8}, shadowOpacity: 0.25, shadowRadius: 16 },
    primaryBtnDisabled: { elevation: 0, shadowOpacity: 0 },
    btnGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    btnText: { color: '#FFF', fontSize: 17, fontWeight: '900', letterSpacing: 0.2 },
    clearResultsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16, padding: 10 },
    clearText: { color: '#94A3B8', fontWeight: '700', fontSize: 13, marginRight: 6 },

    // Results
    resultsContainer: { marginTop: 40, paddingHorizontal: 20 },
    resultsHdr: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingHorizontal: 4 },
    resultsTitle: { fontSize: 11, fontWeight: '900', color: '#94A3B8', letterSpacing: 1.5 },
    hdrBadge: { backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    hdrBadgeText: { fontSize: 10, color: '#64748B', fontWeight: '800' },
    
    processingBox: { alignItems: 'center', paddingVertical: 60 },
    processingText: { fontSize: 14, color: '#64748B', marginTop: 15, fontWeight: '600' },

    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    cardWrapper: { width: (width - 56) / 2, marginBottom: 20 },

    emptyDossier: { width: '100%', alignItems: 'center', paddingVertical: 60, backgroundColor: '#F8FAFC', borderRadius: 32, borderStyle: 'dashed', borderWidth: 2, borderColor: '#E2E8F0' },
    emptyIconCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    emptyLabel: { fontSize: 17, fontWeight: '900', color: '#475569' },
    emptySub: { fontSize: 13, color: '#94A3B8', textAlign: 'center', marginTop: 8, paddingHorizontal: 40, lineHeight: 18 },

    // Detail Immersion
    immersiveHdr: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 44 : 20 },
    hdrBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
    hdrActions: { flexDirection: 'row' }
});
