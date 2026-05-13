// app/splash.tsx
import { useRouter } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Text, View } from "react-native";
import { auth, db } from "../lib/firebase";

export default function Splash() {
  const router = useRouter();
  const fade = useRef(new Animated.Value(0)).current;
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 700, useNativeDriver: true }).start();

    const unsub = onAuthStateChanged(auth, async (user) => {
      // small delay so animation is visible
      await new Promise((r) => setTimeout(r, 600));

      if (!user) {
        router.replace("/auth/login");
        setChecking(false);
        return;
      }

      if (!user.emailVerified) {
        router.replace({ pathname: "/auth/verify", params: { email: user.email || "" } });
        setChecking(false);
        return;
      }

      // check profile
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (!snap.exists()) router.replace("/auth/login" as any);
        else router.replace("/tabs/home" as any);
      } catch (e) {
        router.replace("/auth/login" as any);
      } finally {
        setChecking(false);
      }
    });

    return () => unsub();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: "#f6f2ea", alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={{ alignItems: "center", opacity: fade }}>
        <Text style={{ fontSize: 36, fontWeight: "900", color: "#3BB143", marginBottom: 8 }}>GS</Text>
        <Text style={{ fontSize: 22, fontWeight: "700", color: "#223" }}>GreenSphere</Text>
      </Animated.View>

      {checking && (
        <View style={{ marginTop: 20 }}>
          <ActivityIndicator size="small" />
        </View>
      )}
    </View>
  );
}
