// app/auth/forgot-password.tsx
import React from "react";
import { View, Text, TextInput, TouchableOpacity, Alert, Platform, KeyboardAvoidingView } from "react-native";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { useRouter } from "expo-router";

export default function ForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  async function onReset() {
    try {
      setLoading(true);
      await sendPasswordResetEmail(auth, email.trim());
      Alert.alert("Email sent", "Password reset link sent to your email.");
      router.replace("/auth/login");
    } catch (err: any) {
      Alert.alert("Error", err.message || String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: "#f6f2ea", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <View style={{ width: "100%", maxWidth: 420 }}>
        <View style={{ backgroundColor: "#fbf8f3", borderRadius: 14, padding: 24, elevation: 2 }}>
          <Text style={{ fontSize: 20, fontWeight: "700", color: "#223", marginBottom: 6 }}>Forgot Password?</Text>
          <Text style={{ color: "#666", marginBottom: 12 }}>Enter your email and we'll send a reset link.</Text>

          <Text style={{ marginBottom: 6, color: "#333" }}>Email</Text>
          <TextInput value={email} onChangeText={setEmail} placeholder="Enter your email" autoCapitalize="none" keyboardType="email-address"
            style={{ backgroundColor: "#fff", padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "#eee", marginBottom: 12 }} />

          <TouchableOpacity onPress={onReset} activeOpacity={0.9} style={{ backgroundColor: "#2f5a36", padding: 14, borderRadius: 10, alignItems: "center", marginTop: 8 }}>
            <Text style={{ color: "#fff", fontWeight: "600" }}>{loading ? "Sending..." : "Send Reset Email"}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.replace("/auth/login")} style={{ marginTop: 12, alignItems: "center" }}>
            <Text style={{ color: "#c6862c" }}>Back to Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
