// app/(tabs)/_layout.tsx
import { Ionicons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";
import React from "react";
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import i18n from "../../i18n";
import { onCartChange } from "../../lib/cartEvents";

export default function TabLayout() {
  const router = useRouter();

  // ---------- CartBadge component (reads AsyncStorage and listens to cart events) ----------
  const CartBadge: React.FC<{ routeName?: string }> = ({ routeName = "/cart" }) => {
    const [count, setCount] = useState<number>(0);
    const scale = useRef(new Animated.Value(1)).current;
    const prevRef = useRef<number>(0);
    const mounted = useRef(true);

    const STORAGE_KEY = "@myapp_cart";

    const loadCount = async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        const total = parsed.reduce((s: number, it: any) => s + (Number(it.quantity) || 0), 0);
        if (!mounted.current) return;
        setCount((prev) => {
          // only animate if changed
          if (total !== prev) {
            Animated.sequence([
              Animated.timing(scale, { toValue: 1.25, duration: 120, easing: Easing.out(Easing.ease), useNativeDriver: true }),
              Animated.spring(scale, { toValue: 1, friction: 6, useNativeDriver: true }),
            ]).start();
          }
          return total;
        });
      } catch (e) {
        console.warn("CartBadge loadCount err", e);
      }
    };

    useEffect(() => {
      mounted.current = true;
      // initial load
      loadCount();

      // register listener
      const unsub = onCartChange(() => {
        loadCount();
      });

      return () => {
        mounted.current = false;
        unsub();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <TouchableOpacity
        onPress={() => router.push(routeName as any)}
        style={styles.cartButtonInner}
        activeOpacity={0.85}
      >
        <Ionicons name="cart-outline" size={22} color="#3BB143" />
        <Animated.View
          style={[
            styles.headerBadge,
            { transform: [{ scale }] },
            count === 0 && { opacity: 0.9 }, // subtle when empty
          ]}
        >
          <Text style={styles.headerBadgeText}>{count > 99 ? "99+" : String(count)}</Text>
        </Animated.View>
      </TouchableOpacity>
    );
  };

  // Floating profile (top-right) — navigates to /profile
  const FloatingProfile = () => (
    <View style={styles.floatingProfileContainer} pointerEvents="box-none">
      <TouchableOpacity
        onPress={() => router.push("/profile")}
        style={styles.profileButton}
        accessibilityLabel="Open profile"
        accessibilityRole="button"
      >
        <Ionicons name="person" size={20} color="#fff" />
      </TouchableOpacity>
    </View>
  );

  // Floating cart (bottom-right) — navigates to /cart
  const FloatingCart = () => (
    <View style={styles.floatingCartContainer} pointerEvents="box-none">
      <CartBadge routeName="/cart" />
    </View>
  );

  return (
    <View style={styles.root}>
      <Tabs
        screenOptions={{
          headerShown: false,
          header: () => null,
          tabBarActiveTintColor: "#3BB143",
          tabBarInactiveTintColor: "grey",
        }}
      >
        <Tabs.Screen
          name="home"
          options={{
            title: i18n.t('home'),
            tabBarLabel: i18n.t('home'),
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <Ionicons name="home" color={color} size={24} />
            ),
          }}
        />

        <Tabs.Screen
          name="crops"
          options={{
            title: i18n.t('crop'),
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <Ionicons name="leaf" color={color} size={24} />
            ),
          }}
        />

        <Tabs.Screen
          name="recommend"
          options={{
            title: "Recommendation",
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <Ionicons name="sparkles" color={color} size={24} />
            ),
          }}
        />

        <Tabs.Screen
          name="schemes"
          options={{
            title: i18n.t('schemes'),
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <Ionicons name="document-text" color={color} size={24} />
            ),
          }}
        />

        <Tabs.Screen
          name="equipments"
          options={{
            title: i18n.t('equipment'),
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <Ionicons name="construct" color={color} size={24} />
            ),
          }}
        />



        {/* intentionally NO cart tab here — cart is a standalone route */}
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  floatingProfileContainer: {
    position: "absolute",
    right: 16,
    top: Platform.OS === "ios" ? 60 : 40,
    zIndex: 999,
  },
  profileButton: {
    backgroundColor: "#3BB143",
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  floatingCartContainer: {
    position: "absolute",
    right: 16,
    bottom: Platform.OS === "ios" ? 80 : 72,
    zIndex: 999,
  },
  cartButton: {
    backgroundColor: "#fff",
    padding: Platform.OS === "ios" ? 10 : 12,
    borderRadius: 999,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
  },

  /* inner cart used by CartBadge (keeps layout similar to earlier) */
  cartButtonInner: {
    backgroundColor: "#fff",
    padding: Platform.OS === "ios" ? 10 : 12,
    borderRadius: 999,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    width: 56,
    height: 56,
  },

  headerBadge: {
    position: "absolute",
    right: -6,
    top: -6,
    backgroundColor: "#FFD54A",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  headerBadgeText: {
    color: "#000",
    fontWeight: "700",
    fontSize: 11,
    lineHeight: 12,
  },
});
