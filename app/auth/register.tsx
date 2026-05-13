// app/auth/register.tsx
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  SafeAreaView,
  Dimensions,
} from "react-native";
import { useRouter } from "expo-router";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from "firebase/auth";
import { auth, db } from "../../lib/firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

const { width: SCREEN_W } = Dimensions.get("window");
const CARD_MAX_WIDTH = 720; // Good for tablets too

export default function Register() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSignUp() {
    if (!fullName.trim()) return Alert.alert("Enter your full name.");
    if (!phone.trim()) return Alert.alert("Enter your phone number.");
    if (!email.trim()) return Alert.alert("Enter your email.");
    if (!password.trim()) return Alert.alert("Enter a password.");
    if (password !== confirm) return Alert.alert("Passwords do not match.");

    try {
      setLoading(true);

      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);

      await setDoc(doc(db, "users", cred.user.uid), {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        createdAt: serverTimestamp(),
        lastLogin: serverTimestamp(),
      });

      await sendEmailVerification(cred.user);
      Alert.alert("Verification email sent. Please check your inbox.");

      router.replace({ pathname: "/auth/verify", params: { email: email.trim() } });
    } catch (err: any) {
      Alert.alert("Sign Up Failed", err.message || String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#EAF0E9" }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            padding: 20,
            alignItems: "center",
            paddingBottom: 40,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={{
              width: "100%",
              maxWidth: CARD_MAX_WIDTH,
              backgroundColor: "#fff",
              borderRadius: 14,
              padding: 24,
              shadowColor: "#000",
              shadowOpacity: 0.05,
              elevation: 2,
            }}
          >
            <View style={{ alignItems: "center", marginBottom: 12 }}>
              <Image
                source={{ uri: "file:///mnt/data/388f5f36-f6ec-434b-ab40-003edb8284cb.jpg" }}
                style={{ width: 56, height: 56, marginBottom: 8, borderRadius: 12 }}
                resizeMode="cover"
              />
              <Text style={{ fontSize: 22, fontWeight: "700", color: "#223" }}>
                Create Your Account
              </Text>
              <Text
                style={{
                  color: "#666",
                  textAlign: "center",
                  marginTop: 6,
                  marginBottom: 14,
                }}
              >
                Join our community to manage your farm more efficiently.
              </Text>
            </View>

            {/* FORM FIELDS */}
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              placeholder="Enter your full name"
              value={fullName}
              onChangeText={setFullName}
              style={styles.input}
            />

            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              placeholder="Enter your phone"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              style={styles.input}
            />

            <Text style={styles.label}>Email Address</Text>
            <TextInput
              placeholder="you@email.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={styles.input}
            />

            <Text style={styles.label}>Confirm Password</Text>
            <TextInput
              placeholder="Confirm your password"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              style={styles.input}
            />

            <Text style={styles.label}>Address</Text>
            <TextInput
              placeholder="Enter your address"
              value={address}
              onChangeText={setAddress}
              style={[styles.input, { height: 90, paddingTop: 12 }]}
              multiline
            />

            {/* SIGN UP BUTTON */}
            <TouchableOpacity
              onPress={onSignUp}
              activeOpacity={0.9}
              style={{
                backgroundColor: "#2f5a36",
                paddingVertical: 14,
                borderRadius: 10,
                alignItems: "center",
                marginTop: 18,
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>
                {loading ? "Creating..." : "Sign Up"}
              </Text>
            </TouchableOpacity>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "center",
                marginTop: 12,
              }}
            >
              <Text style={{ color: "#666" }}>Already have an account? </Text>
              <Text
                style={{ color: "#2f5a36", fontWeight: "700" }}
                onPress={() => router.replace("/auth/login")}
              >
                Log In
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = {
  input: {
    backgroundColor: "#FAFAFA",
    padding: Platform.OS === "ios" ? 14 : 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    marginBottom: 12,
    color: "#222",
  },
  label: {
    color: "#333",
    marginBottom: 6,
    marginTop: 4,
    fontWeight: "600",
  },
};
