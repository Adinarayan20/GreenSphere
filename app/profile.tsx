// app/profile.tsx
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { getAuth, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import i18n from "../i18n";
import { db } from "../lib/firebase";

const USER_DOC_PATH = "users";
const HIDDEN_KEYS = new Set([
  "createdAt",
  "created_at",
  "updatedAt",
  "updated_at",
  "lastLogin",
  "last_login",
  "lastSeen",
  "password",
  "salt",
  "__v",
  "uid",
]);

export default function ProfileScreen() {
  const auth = getAuth();
  const user = auth.currentUser;
  const router = useRouter();

  const [userData, setUserData] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState(i18n.locale);

  // small entrance animations
  const avatarScale = useRef(new Animated.Value(0.95)).current;
  const cardTranslate = useRef(new Animated.Value(18)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;

  const fetchProfile = useCallback(async () => {
    if (!user) {
      setUserData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const ref = doc(db, USER_DOC_PATH, user.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) setUserData(snap.data() as Record<string, any>);
      else setUserData(null);
    } catch (err) {
      console.warn("Failed to load profile:", err);
      setUserData(null);
    } finally {
      setLoading(false);
      Animated.sequence([
        Animated.spring(avatarScale, { toValue: 1, friction: 6, useNativeDriver: true }),
        Animated.parallel([
          Animated.timing(cardTranslate, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.timing(cardOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        ]),
      ]).start();
    }
  }, [user, avatarScale, cardTranslate, cardOpacity]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProfile();
    setRefreshing(false);
  }, [fetchProfile]);

  const pickName = (raw: Record<string, any> | null) => {
    if (!raw) return null;
    const candidates = [
      raw.fullName,
      raw.full_name,
      raw.name,
      raw.displayName,
      raw.firstName && raw.lastName ? `${raw.firstName} ${raw.lastName}` : null,
      raw.firstName,
      raw.lastName,
      raw.username,
    ];
    for (const c of candidates) {
      if (c && typeof c === "string" && c.trim().length > 0) return c.trim();
    }
    if (user?.displayName) return user.displayName;
    if (user?.email) return user.email.split("@")[0];
    return "No Name";
  };

  const photoUrl = userData?.photoURL || user?.photoURL || null;
  const displayName = pickName(userData);

  // prepare display entries (include email)
  const entries = Object.entries(userData || {})
    .filter(([k, v]) => !HIDDEN_KEYS.has(k))
    .filter(([_, v]) => v !== undefined && v !== null && String(v).trim() !== "")
    .sort((a, b) => {
      const order = ["phone", "mobile", "email", "address", "village", "district", "state", "fullName", "name"];
      const ia = order.indexOf(a[0].toLowerCase());
      const ib = order.indexOf(b[0].toLowerCase());
      if (ia >= 0 && ib >= 0) return ia - ib;
      if (ia >= 0) return -1;
      if (ib >= 0) return 1;
      return a[0].localeCompare(b[0]);
    });

  const toLabel = (key: string) =>
    key
      .replace(/([A-Z])/g, " $1")
      .replace(/[_-]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim();

  const toReadable = (val: any) => {
    if (!val) return "";
    if (typeof val === "object") {
      if (typeof val.toDate === "function") {
        try {
          return val.toDate().toLocaleString();
        } catch { }
      }
      if (val.seconds) {
        try {
          const d = new Date(val.seconds * 1000 + (val.nanoseconds ? val.nanoseconds / 1000000 : 0));
          return d.toLocaleString();
        } catch { }
      }
      return JSON.stringify(val);
    }
    return String(val);
  };

  // navigate to profile edit page
  const onUpdateProfile = () => {
    router.push("/profile/edit");
  };

  const onLogout = async () => {
    Alert.alert("Logout", "Do you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await signOut(auth);
            router.replace("/auth/login" as any);
          } catch (e) {
            console.warn("Sign out failed", e);
            Alert.alert("Error", "Failed to sign out. Try again.");
          }
        },
      },
    ]);
  };

  const changeLanguage = async (lang: string) => {
    try {
      i18n.locale = lang;
      setCurrentLanguage(lang);
      await AsyncStorage.setItem("@app_language", lang);
      Alert.alert(i18n.t('language'), i18n.t('language_updated'));
    } catch (e) {
      console.warn("Failed to change language", e);
    }
  };

  const languages = [
    { code: "en", label: "English", emoji: "🇬🇧" },
    { code: "hi", label: "हिंदी", emoji: "🇮🇳" },
    { code: "kn", label: "ಕನ್ನಡ", emoji: "🇮🇳" },
    { code: "pa", label: "ਪੰਜਾਬੀ", emoji: "🇮🇳" },
  ];

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#0E6B3E" />
        <Text style={{ marginTop: 8 }}>Loading profile…</Text>
      </SafeAreaView>
    );
  }

  // safe top inset
  const topInset = Platform.OS === "android" ? StatusBar.currentHeight ?? 24 : 44;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[styles.container]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* header */}
        <View style={[styles.header, { paddingTop: topInset + 8 }]}>
          <View style={styles.headerInner}>
            <Animated.View style={[styles.avatarWrap, { transform: [{ scale: avatarScale }] }]}>
              {photoUrl ? (
                <Image source={{ uri: photoUrl }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitials}>
                    {(displayName || "U")
                      .split(" ")
                      .map((s) => s[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </Text>
                </View>
              )}
            </Animated.View>

            <View style={styles.nameWrap}>
              <Text style={styles.name} numberOfLines={2}>
                {displayName}
              </Text>
            </View>
          </View>

          {/* decorative circles */}
          <View style={styles.decorative}>
            <View style={styles.circleLarge} />
            <View style={styles.circleSmall} />
          </View>
        </View>

        {/* info card */}
        <Animated.View
          style={[
            styles.card,
            {
              marginTop: 10, // ensure card sits below header (fix overlap)
              transform: [{ translateY: cardTranslate }],
              opacity: cardOpacity,
            },
          ]}
        >
          <Text style={styles.cardTitle}>User Details</Text>

          {entries.length === 0 ? (
            <Text style={styles.emptyText}>No additional details saved.</Text>
          ) : (
            entries.map(([key, val]) => {
              const label = toLabel(key);
              const value = typeof val === "object" ? toReadable(val) : String(val);
              return (
                <View key={key} style={styles.fieldRow}>
                  <Text style={styles.fieldLabel}>{label}</Text>
                  <Text style={styles.fieldValue}>{value}</Text>
                </View>
              );
            })
          )}

          {/* Language Selector */}
          <View style={{ marginTop: 16 }}>
            <Text style={styles.cardTitle}>{i18n.t('language')}</Text>
            <View style={styles.languageGrid}>
              {languages.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.languageBtn,
                    currentLanguage === lang.code && styles.languageBtnActive,
                  ]}
                  onPress={() => changeLanguage(lang.code)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.languageEmoji}>{lang.emoji}</Text>
                  <Text
                    style={[
                      styles.languageLabel,
                      currentLanguage === lang.code && styles.languageLabelActive,
                    ]}
                  >
                    {lang.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Update Profile button (non-overlapping, inside card) */}
          <TouchableOpacity style={styles.updateBtn} onPress={onUpdateProfile} activeOpacity={0.85}>
            <Ionicons name="create-outline" size={18} color="#0E6B3E" />
            <Text style={styles.updateText}>Update Profile</Text>
          </TouchableOpacity>

          <View style={{ height: 8 }} />

          <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
            <Ionicons name="log-out-outline" size={18} color="#fff" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </Animated.View>

        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F3F7FA",
    paddingTop: Platform.OS === "android" ? 0 : 0,
  },
  container: {
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    backgroundColor: "#0E6B3E",
    justifyContent: "center",
    alignItems: "center",
  },

  header: {
    backgroundColor: "#0E6B3E",
    paddingBottom: 18,
    paddingHorizontal: 18,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    overflow: "hidden",
  },
  headerInner: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatarWrap: {
    width: 84,
    height: 84,
    borderRadius: 42,
    overflow: "hidden",
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  avatar: { width: 84, height: 84, borderRadius: 42 },
  avatarFallback: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitials: {
    fontSize: 26,
    fontWeight: "800",
    color: "#0E6B3E",
  },

  nameWrap: {
    flex: 1,
    paddingLeft: 12,
    paddingRight: 12,
    justifyContent: "center",
  },
  name: {
    fontSize: 22,
    fontWeight: "900",
    color: "#fff",
    lineHeight: 28,
  },

  decorative: {
    position: "absolute",
    right: -40,
    bottom: -30,
    width: 200,
    height: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  circleLarge: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255,255,255,0.06)",
    right: -30,
    bottom: -30,
  },
  circleSmall: {
    position: "absolute",
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "rgba(255,255,255,0.08)",
    right: 30,
    bottom: 12,
  },

  card: {
    marginHorizontal: 18,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 18,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#163A2D",
    marginBottom: 12,
  },
  emptyText: { color: "#666" },

  fieldRow: { marginBottom: 14 },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#8A8A8A",
  },
  fieldValue: {
    marginTop: 6,
    fontSize: 16,
    fontWeight: "800",
    color: "#12211A",
  },

  updateBtn: {
    marginTop: 8,
    backgroundColor: "#F0FFF4",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#D8F0DD",
    flexDirection: "row",
  },
  updateText: {
    marginLeft: 8,
    color: "#0E6B3E",
    fontWeight: "800",
  },

  logoutBtn: {
    marginTop: 8,
    backgroundColor: "#E23B3B",
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: {
    color: "#fff",
    fontWeight: "800",
    marginLeft: 8,
  },

  // Language selector styles
  languageGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  languageBtn: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "#F5F5F5",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  languageBtnActive: {
    backgroundColor: "#E8F5E9",
    borderColor: "#0E6B3E",
  },
  languageEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  languageLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#666",
  },
  languageLabelActive: {
    color: "#0E6B3E",
    fontWeight: "800",
  },
});
