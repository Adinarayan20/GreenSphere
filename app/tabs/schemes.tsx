import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import * as Haptics from 'expo-haptics';
import { collection, getDocs } from "firebase/firestore";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { onCartChange } from "../../lib/cartEvents";
import { db } from "../../lib/firebase";

import SchemeCard from "../../components/scheme/schemecard";
import SchemeDetail, {
  SchemeBase,
} from "../../components/scheme/schemedetail";

type Scheme = SchemeBase & { id: string };

const SchemesScreen = () => {
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchText, setSearchText] = useState("");
  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);

  const router = useRouter();
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const loadC = async () => {
      try {
        const raw = await AsyncStorage.getItem("@myapp_cart");
        const parsed = raw ? JSON.parse(raw) : [];
        setCartCount(parsed.reduce((s: number, it: any) => s + (it.quantity || 0), 0));
      } catch (_) { }
    };
    loadC();
    const unsub = onCartChange(loadC);
    return () => { unsub(); };
  }, []);

  const CartCountBadge = () => cartCount > 0 ? (
    <View style={styles.notifDot}>
      <Text style={{ fontSize: 8, color: '#fff', fontWeight: '900' }}>{cartCount > 9 ? '9+' : cartCount}</Text>
    </View>
  ) : null;

  const fetchSchemes = async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const snap = await getDocs(collection(db, "schemes"));
      const list: Scheme[] = [];

      snap.forEach((doc) => {
        list.push({ id: doc.id, ...(doc.data() as SchemeBase) });
      });

      setSchemes(list);
      setError(null);
    } catch (err) {
      console.log("Error loading schemes:", err);
      setError("Failed to load schemes");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSchemes();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchSchemes(true);
  }, []);

  // Search filter
  const filteredSchemes = useMemo(() => {
    if (!searchText.trim()) return schemes;

    const q = searchText.toLowerCase();

    return schemes.filter((s) => {
      const name = (s.name || "").toLowerCase();
      const summary = (s.summary || "").toLowerCase();
      const tags = (s.tags || []).join(" ").toLowerCase();

      return (
        name.includes(q) ||
        summary.includes(q) ||
        tags.includes(q)
      );
    });
  }, [schemes, searchText]);

  // Detail page
  if (selectedScheme) {
    return (
      <SchemeDetail
        scheme={selectedScheme}
        onBack={() => setSelectedScheme(null)}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />

      {/* ═══ FIXED WHITE HEADER (CONSISTENT STYLE) ═══ */}
      <View style={styles.header}>
        <View>
          <View style={styles.locationRow}>
            <Ionicons name="location-sharp" size={13} color="#3BB143" />
            <Text style={styles.locationText}>India • Digital Port</Text>
            <Ionicons name="chevron-down" size={11} color="#999" style={{ marginLeft: 2 }} />
          </View>
          <Text style={styles.brandName}>GreenSphere 🏛️</Text>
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

      {/* Search Bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#BDBDBD" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search schemes or tags..."
            placeholderTextColor="#C0C0C0"
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={18} color="#BDBDBD" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* List */}
      {loading && !refreshing && schemes.length === 0 ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#3BB143" />
        </View>
      ) : error ? (
        <View style={styles.centerContent}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : filteredSchemes.length === 0 && !loading ? (
        // Show empty state only if not loading initial data
        <View style={styles.centerContent}>
          <Text style={styles.emptyText}>No schemes found.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredSchemes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24, paddingHorizontal: 20 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#3BB143"]} tintColor="#3BB143" />
          }
          renderItem={({ item }) => (
            <SchemeCard
              name={item.name}
              summary={item.summary}
              tags={item.tags}
              onPress={() => setSelectedScheme(item)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
};

export default SchemesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFB" },
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16,
  },
  searchBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F5F5F5', borderRadius: 14,
    paddingHorizontal: 14, height: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: "#1F2937",
    fontWeight: "500",
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    fontSize: 15,
    color: "#EF4444",
    fontWeight: "500",
  },
  emptyText: {
    fontSize: 15,
    color: "#9CA3AF",
    fontWeight: "500",
  },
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
});
