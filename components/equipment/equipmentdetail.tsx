import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from 'expo-haptics';
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { onCartChange } from "../../lib/cartEvents";
import { getEquipmentImageUrl } from "../../lib/equipmentImageMapping";
import { db } from "../../lib/firebase";

const { width, height } = Dimensions.get("window");

const chooseImageUrlFromRaw = (raw: any = {}, itemId: string | null = null): string => {
  if (itemId) {
    const driveUrl = getEquipmentImageUrl(String(itemId));
    if (driveUrl) return driveUrl;
  }
  return raw.image_url || raw.imageUrl || "";
};

const CartCountBadge = ({ count }: { count: number }) => {
  if (count <= 0) return null;
  return (
    <View style={styles.badgeContainer}>
      <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
    </View>
  );
};

interface EquipmentItem {
  id: string;
  name: string;
  category: string;
  environment_type?: string;
  price: number;
  rental_price_daily: number;
  brand_name?: string;
  description: string;
  technical_specs?: {
    power?: string;
    engine_type?: string;
    PTO_HP?: string;
    transmission?: string;
    efficiency?: string;
    material?: string;
    warranty?: string;
    [key: string]: any;
  };
  is_available: boolean;
  image_url: string;
  [key: string]: any;
}

const SpecItem = ({ icon, label, value }: { icon: any; label: string; value: string | number }) => (
  <View style={styles.specItem}>
    <View style={styles.specIconBox}>
      <Ionicons name={icon} size={18} color="#059669" />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.specLabel} numberOfLines={1}>{label}</Text>
      <Text style={styles.specValue} numberOfLines={2}>{value}</Text>
    </View>
  </View>
);

const EquipmentDetail = ({ route, navigation, onAddToCart, onRent }: any) => {
  const idFromRoute = route?.params?.id;
  const itemFromRoute = route?.params?.item || null;

  const [item, setItem] = useState<EquipmentItem | null>(itemFromRoute);
  const [loading, setLoading] = useState(false);
  const [similar, setSimilar] = useState<EquipmentItem[]>([]);
  const [simLoading, setSimLoading] = useState(false);
  const [rentalDays, setRentalDays] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);
  const router = useRouter();

  const normalize = (snapId: string, raw: any = {}): EquipmentItem => ({
    ...raw,
    id: snapId,
    name: raw.name || raw.title || "Unknown Machine",
    category: raw.category || raw.type || raw.environment_type || "Mechanical",
    image_url: chooseImageUrlFromRaw(raw, snapId),
    price: raw.price || 0,
    rental_price_daily: raw.rental_price_daily || raw.rentalPrice || 0,
    description: raw.description || "No tactical description available for this unit.",
    is_available: raw.is_available ?? true,
    technical_specs: raw.technical_specs || {},
  });

  useEffect(() => {
    const fetchById = async (id: string) => {
      setLoading(true);
      try {
        const snap = await getDoc(doc(db, "agricultureEquipment", id));
        if (snap.exists()) setItem(normalize(snap.id, snap.data()));
      } finally {
        setLoading(false);
      }
    };
    if (!itemFromRoute && idFromRoute) fetchById(idFromRoute);
    else if (itemFromRoute) setItem(normalize(itemFromRoute.id, itemFromRoute));
  }, [idFromRoute, itemFromRoute]);

  useEffect(() => {
    const loadCart = async () => {
      try {
        const raw = await AsyncStorage.getItem("@myapp_cart");
        const parsed = raw ? JSON.parse(raw) : [];
        setCartCount(parsed.length);
      } catch (e) {
        setCartCount(0);
      }
    };
    loadCart();
    const unsub = onCartChange(loadCart);
    return () => { unsub(); };
  }, []);

  useEffect(() => {
    const fetchSimilar = async () => {
      if (!item) return;
      setSimLoading(true);
      try {
        const snap = await getDocs(collection(db, "agricultureEquipment"));
        const docs = snap.docs.map((d) => normalize(d.id, d.data())).filter(d => d.id !== item.id);
        const matched = docs.filter(d => d.category === item.category);
        setSimilar(matched.length ? matched.slice(0, 6) : docs.slice(0, 6));
      } finally {
        setSimLoading(false);
      }
    };
    fetchSimilar();
  }, [item]);

  if (loading && !item) {
    return (
      <View style={styles.centered}><ActivityIndicator size="large" color="#059669" /></View>
    );
  }

  if (!item) return null;

  const shareItem = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try { await Share.share({ message: `Check out the ${item.name} on GreenSphere!` }); } catch { }
  };

  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* IMMERSIVE HEADER */}
      <View style={[
        styles.floatingHeader,
        scrollOffset > 100 && styles.headerOpaque
      ]}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.hdrBtn}>
          <Ionicons name="chevron-back" size={24} color={scrollOffset > 100 ? "#1E2937" : "#FFF"} />
        </TouchableOpacity>
        <View style={styles.hdrActions}>
          <TouchableOpacity onPress={() => router.push('/profile')} style={styles.hdrBtn}>
            <Ionicons name="person-outline" size={20} color={scrollOffset > 100 ? "#1E2937" : "#FFF"} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/cart')} style={[styles.hdrBtn, { marginLeft: 12 }]}>
            <Ionicons name="cart-outline" size={20} color={scrollOffset > 100 ? "#1E2937" : "#FFF"} />
            <CartCountBadge count={cartCount} />
          </TouchableOpacity>
          <TouchableOpacity onPress={shareItem} style={[styles.hdrBtn, { marginLeft: 12 }]}>
            <Ionicons name="share-outline" size={20} color={scrollOffset > 100 ? "#1E2937" : "#FFF"} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollBody}
        onScroll={(e) => setScrollOffset(e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
      >
        {/* HERO IMAGE SECTION */}
        <View style={styles.heroBox}>
          <Image source={{ uri: item.image_url }} style={styles.heroImg} resizeMode="cover" />
          <LinearGradient colors={['rgba(0,0,0,0.5)', 'transparent', 'rgba(0,0,0,0.6)']} style={StyleSheet.absoluteFillObject} />
          <SafeAreaView style={styles.heroContent}>
            <View style={styles.badgeRow}>
              <View style={styles.statusBadge}>
                <View style={[styles.statusDot, { backgroundColor: item.is_available ? '#10B981' : '#EF4444' }]} />
                <Text style={styles.statusText}>{item.is_available ? 'AVAILABLE' : 'OUT OF STOCK'}</Text>
              </View>
            </View>
            <View style={styles.heroTitleRow}>
              <View>
                <Text style={styles.machineCat}>{(item.brand_name || item.category).toUpperCase()}</Text>
                <Text style={styles.machineName}>{item.name}</Text>
              </View>
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.detailsContent}>
          {/* QUICK STATS */}
          <View style={styles.statsBar}>
            <View style={styles.priceBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.priceLabel}>PURCHASE</Text>
                <Text style={styles.priceValue}>₹{item.price.toLocaleString("en-IN")}</Text>
              </View>
              {item.rental_price_daily > 0 && item.price >= 2000 && (
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.priceLabel}>RENTAL</Text>
                  <Text style={[styles.priceValue, { color: '#0EA5E9' }]}>₹{item.rental_price_daily}/D</Text>
                </View>
              )}
            </View>
          </View>

          {/* DESCRIPTION */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Technical Overview</Text>
            <Text style={styles.descriptionText}>{item.description}</Text>
          </View>

          {/* SPECS GRID */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Machine Configuration</Text>
            <View style={styles.specsGrid}>
              <SpecItem icon="hardware-chip-outline" label="Power" value={item.technical_specs?.power || "N/A"} />
              <SpecItem icon="cog-outline" label="Engine" value={item.technical_specs?.engine_type || "Diesel"} />
              <SpecItem icon="flash-outline" label="PTO Power" value={item.technical_specs?.PTO_HP || "N/A"} />
              <SpecItem icon="repeat-outline" label="Gears" value={item.technical_specs?.transmission || "Manual"} />
              <SpecItem icon="business-outline" label="Mfg Brand" value={item.brand_name || "Mahindra"} />
              <SpecItem icon="leaf-outline" label="Field Use" value={item.environment_type || "Traditional"} />
            </View>
          </View>

          {/* RENTAL POLICY & DURATION (Optional) */}
          {item.rental_price_daily > 0 && item.price >= 2000 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Rental Terms & Duration</Text>
              <View style={styles.rentalPolicyBox}>
                <View style={styles.durationSelector}>
                  <Text style={styles.durationLabel}>Rental Period (Days)</Text>
                  <View style={styles.durationControls}>
                    <TouchableOpacity onPress={() => setRentalDays(Math.max(1, rentalDays - 1))} style={styles.durationBtn}>
                      <Ionicons name="remove" size={20} color="#059669" />
                    </TouchableOpacity>
                    <Text style={styles.durationValue}>{rentalDays}</Text>
                    <TouchableOpacity onPress={() => setRentalDays(Math.min(7, rentalDays + 1))} style={styles.durationBtn}>
                      <Ionicons name="add" size={20} color="#059669" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.policyDivider} />

                <View style={styles.fineInfo}>
                  <Ionicons name="alert-circle" size={20} color="#F59E0B" style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fineTitle}>Late Return Policy</Text>
                    <Text style={styles.fineText}>
                      A late fee of ₹{(item.rental_price_daily * 1.5).toFixed(0)}/day (1.5x daily rent) will apply if returned after the agreed {rentalDays} {rentalDays === 1 ? 'day' : 'days'} rental period.
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* SIMILAR ITEMS */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Alternative Fleet</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.similarScroll}>
              {simLoading ? <ActivityIndicator color="#059669" /> : similar.map(s => (
                <TouchableOpacity key={s.id} style={styles.simCard} onPress={() => setItem(s)}>
                  <Image source={{ uri: s.image_url }} style={styles.simImg} />
                  <Text style={styles.simName} numberOfLines={1}>{s.name}</Text>
                  <Text style={styles.simPrice}>₹{s.price.toLocaleString("en-IN")}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </ScrollView>

      {/* FIXED ACTION FOOTER */}
      <View style={styles.footerActions}>
        {item.rental_price_daily > 0 && item.price >= 2000 && (
          <TouchableOpacity
            style={[styles.secondaryAction, { flex: 1.2 }]}
            onPress={() => onRent?.(rentalDays)}
          >
            <Text style={styles.secondaryActionText}>Rent for {rentalDays}D</Text>
            <Text style={styles.rentTotalTxt}>₹{(item.rental_price_daily * rentalDays).toLocaleString("en-IN")}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.primaryAction, { flex: (item.rental_price_daily > 0 && item.price >= 2000) ? 2 : 1 }]}
          onPress={() => onAddToCart?.()}
        >
          <LinearGradient colors={['#059669', '#10B981']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryActionGrad}>
            <Ionicons name="cart" size={18} color="#FFF" style={{ marginRight: 6 }} />
            <Text style={styles.primaryActionText}>Buy Unit</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: "#FFF" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },

  floatingHeader: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 50 : 36,
    paddingBottom: 12,
  },
  headerOpaque: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  hdrBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.35)', // Darker background for visibility on light images
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 12,
  },
  hdrActions: { flexDirection: 'row', alignItems: 'center' },

  badgeContainer: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFF',
  },
  badgeText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '900',
  },

  scrollBody: { paddingBottom: 120 },
  heroBox: { width: width, height: height * 0.45, backgroundColor: '#000' },
  heroImg: { width: '100%', height: '100%' },
  heroContent: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', padding: 24 },
  badgeRow: { marginBottom: 16 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start' },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 8 },
  statusText: { color: '#FFF', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  machineCat: { color: '#10B981', fontSize: 12, fontWeight: '900', letterSpacing: 1.5, marginBottom: 4 },
  machineName: { color: '#FFF', fontSize: 26, fontWeight: '900', letterSpacing: -0.5 },
  heroTitleRow: { flexDirection: 'row', alignItems: 'center' },

  detailsContent: { paddingHorizontal: 24, marginTop: -30, backgroundColor: '#FFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingVertical: 32 },

  statsBar: { flexDirection: 'row', backgroundColor: '#F8FAFC', borderRadius: 24, padding: 20, marginBottom: 32, borderWidth: 1, borderColor: '#F1F5F9' },
  priceBox: { flexDirection: 'row', justifyContent: 'space-between', flex: 1 },
  priceLabel: { fontSize: 8, fontWeight: "800", color: "#94A3B8", marginBottom: 2, letterSpacing: 0.5 },
  priceValue: { fontSize: 13, fontWeight: "900", color: "#059669" },

  section: { marginBottom: 32 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', marginBottom: 16, letterSpacing: -0.3 },
  descriptionText: { fontSize: 15, color: '#475569', lineHeight: 24 },

  specsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  specItem: { 
    width: (width - 64) / 2, 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#F8FAFC', 
    padding: 12, 
    borderRadius: 16, 
    borderWidth: 1, 
    borderColor: '#F1F5F9',
    minHeight: 64 // Added minHeight for content consistency
  },
  specIconBox: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#ECFDF5', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  specLabel: { fontSize: 10, fontWeight: '800', color: '#94A3B8', marginBottom: 1 },
  specValue: { fontSize: 12, fontWeight: '700', color: '#1E293B', flexShrink: 1 },

  rentalPolicyBox: { backgroundColor: '#FFF7ED', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#FFEDD5' },
  durationSelector: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  durationLabel: { fontSize: 14, fontWeight: '800', color: '#9A3412' },
  durationControls: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 12, padding: 4, borderWidth: 1, borderColor: '#FED7AA' },
  durationBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  durationValue: { fontSize: 16, fontWeight: '900', color: '#1E293B', marginHorizontal: 16 },
  policyDivider: { height: 1, backgroundColor: '#FFEDD5', marginVertical: 15 },
  fineInfo: { flexDirection: 'row', alignItems: 'flex-start' },
  fineTitle: { fontSize: 13, fontWeight: '900', color: '#9A3412', marginBottom: 2 },
  fineText: { fontSize: 12, color: '#C2410C', lineHeight: 18, fontWeight: '500' },

  similarScroll: { paddingRight: 40 },
  simCard: { width: 150, marginRight: 16 },
  simImg: { width: '100%', height: 100, borderRadius: 16, marginBottom: 10, backgroundColor: '#F1F5F9' },
  simName: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginBottom: 4 },
  simPrice: { fontSize: 13, fontWeight: '800', color: '#059669' },

  footerActions: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFF', paddingHorizontal: 20, paddingVertical: 20, paddingBottom: Platform.OS === 'ios' ? 40 : 20, flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  primaryAction: { height: 56, borderRadius: 18, overflow: 'hidden' },
  primaryActionGrad: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  primaryActionText: { color: '#FFF', fontSize: 15, fontWeight: '900' },
  secondaryAction: { height: 56, borderRadius: 18, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  secondaryActionText: { color: '#1E293B', fontSize: 13, fontWeight: '900' },
  rentTotalTxt: { color: '#0EA5E9', fontSize: 10, fontWeight: '800' },
});

export default EquipmentDetail;
