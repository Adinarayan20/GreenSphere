// app/auth/verify.tsx
import { useLocalSearchParams, useRouter } from "expo-router";
import { sendEmailVerification } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import React from "react";
import { Alert, KeyboardAvoidingView, Platform, Text, TouchableOpacity, View } from "react-native";
import { db } from "../..//lib/firebase";
import { auth } from "../../lib/firebase";

export default function Verify() {
  const { email } = useLocalSearchParams();
  const router = useRouter();
  const [resending, setResending] = React.useState(false);
  const [checking, setChecking] = React.useState(false);

  async function resend() {
    try {
      setResending(true);
      if (!auth.currentUser) return Alert.alert("Not signed in", "Sign in first then resend.");
      await sendEmailVerification(auth.currentUser);
      Alert.alert("Sent", "Verification email resent.");
    } catch (err: any) {
      Alert.alert("Error", err.message || String(err));
    } finally {
      setResending(false);
    }
  }

  async function checkVerified() {
    try {
      setChecking(true);
      if (!auth.currentUser) return Alert.alert("Not signed in", "Sign in first then verify.");
      await auth.currentUser.reload();
      if (auth.currentUser.emailVerified) {
        // check Firestore profile -> route accordingly
        const snap = await getDoc(doc(db, "users", auth.currentUser.uid));
        if (!snap.exists()) router.replace("/auth/register");
        else router.replace("/tabs/home" as any);
      } else {
        Alert.alert("Not verified", "Please click the link in your email.");
      }
    } catch (err: any) {
      Alert.alert("Error", err.message || String(err));
    } finally {
      setChecking(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: "#f6f2ea", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <View style={{ width: "100%", maxWidth: 420 }}>
        <View style={{ backgroundColor: "#fbf8f3", borderRadius: 14, padding: 24, elevation: 2 }}>
          <Text style={{ fontSize: 20, fontWeight: "700", color: "#223", marginBottom: 8 }}>Verify your email</Text>
          <Text style={{ color: "#666", marginBottom: 16 }}>We sent a verification link to: {email}</Text>

          <TouchableOpacity onPress={checkVerified} activeOpacity={0.9} style={{ backgroundColor: "#2f5a36", padding: 14, borderRadius: 10, alignItems: "center", marginBottom: 12 }}>
            <Text style={{ color: "#fff", fontWeight: "600" }}>{checking ? "Checking..." : "I have verified — Check"}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={resend} activeOpacity={0.9} style={{ alignItems: "center", marginBottom: 12 }}>
            <Text style={{ color: "#c6862c" }}>{resending ? "Resending..." : "Resend verification email"}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.replace("/auth/login")} style={{ alignItems: "center" }}>
            <Text style={{ color: "#c6862c" }}>Back to Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
